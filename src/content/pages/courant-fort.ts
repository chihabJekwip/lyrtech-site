import type { ContentPage } from "../types.ts";

/** Cocon courant fort : public B2B (promoteurs, industriels, tertiaire, bureaux d'études, entreprises générales) */
export const courantFortPages: ContentPage[] = [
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
        "Réalisation de TGBT, tableaux divisionnaires et distribution électrique basse tension : dimensionnement, sélectivité, montage, essais. Partout au Maroc.",
    },
    h1: "TGBT électrique et distribution basse tension",
    lead:
      "Le TGBT reçoit l'énergie à l'entrée du bâtiment et la répartit vers chaque tableau d'étage, de zone ou de machine. Lyrtech dimensionne, monte, raccorde et essaie le TGBT et la distribution qui en part, des colonnes montantes jusqu'aux tableaux divisionnaires.",
    essentials: [
      "Dimensionnement à partir du bilan de puissance, des courants de court-circuit et de la sélectivité recherchée",
      "Tableaux conçus avec une réserve de place et de puissance pour les extensions",
      "Distribution par câbles ou canalisations préfabriquées, sur chemins de câbles repérés",
      "Essais et procès-verbaux avant mise sous tension, schémas mis à jour à la réception",
    ],
    sections: [
      {
        id: "role",
        title: "Le rôle du TGBT dans l'installation",
        blocks: [
          "Le tableau général basse tension est le point de départ de toute l'installation intérieure. Il reçoit l'alimentation du distributeur ou du transformateur du site, protège la liaison qui le précède et distribue l'énergie vers les tableaux divisionnaires, les équipements techniques et les départs directs.",
          "Un TGBT bien conçu se reconnaît à trois choses : un défaut sur un départ ne coupe pas tout le bâtiment, chaque départ est identifiable sans ouvrir les gaines, et il reste de la place pour l'extension que personne n'avait prévue. Pour les notions de base (composition, formes, normes), consultez notre [guide complet du TGBT](/guides/tgbt).",
        ],
      },
      {
        id: "dimensionnement",
        title: "Dimensionnement : ce que nous calculons avant de commander",
        blocks: [
          "Le choix des appareils d'un TGBT découle de quelques calculs qui conditionnent la sécurité et la continuité de service. Nous les menons à partir des pièces du bureau d'études, ou nous les établissons lorsque le dossier ne les contient pas.",
          {
            defs: [
              {
                term: "Bilan de puissance",
                text: "Puissances installées par départ, coefficients d'utilisation et de simultanéité, puissance appelée et réserve : il fixe le calibre de l'arrivée, du jeu de barres et des départs principaux.",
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
        title: "Exécution, essais et réception",
        blocks: [
          {
            ol: [
              "Analyse du dossier et des plans, questions techniques au bureau d'études.",
              "Plans d'exécution, schémas des tableaux et synoptique soumis au visa.",
              "Montage des tableaux, pose des supports et tirage des câbles.",
              "Raccordements, serrages au couple et repérage des départs.",
              "Essais hors tension puis sous tension : continuité, isolement, prise de terre, fonctionnement des protections différentielles et des inverseurs.",
              "Réception, procès-verbaux et dossier des ouvrages exécutés.",
            ],
          },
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
        a: "Oui. Nous établissons les schémas et les plans d'exécution à partir du dossier du bureau d'études, nous signalons les incohérences éventuelles et nous soumettons nos documents au visa avant fabrication.",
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
    related: ["/guides/tgbt", "/courant-fort/electricite-industrielle-tertiaire", "/courant-fort/mise-en-conformite", "/guides/cfo-cfa"],
    published: "2026-12-13",
    updated: "2026-12-13",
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
          "En amont, la qualité de la distribution dépend du TGBT et des tableaux principaux : nous les traitons sur notre page [TGBT et distribution](/courant-fort/tgbt-distribution).",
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
      {
        id: "documents",
        title: "Documents et réception",
        blocks: [
          "Chaque chantier se termine par des essais consignés et un dossier des ouvrages exécutés : plans de distribution, schémas des tableaux, procès-verbaux de mesures et documentations des équipements. Sur une installation existante qui présente des écarts, la remise à niveau suit la démarche décrite sur notre page [mise en conformité](/courant-fort/mise-en-conformite).",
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
        a: "Oui. Nous exécutons à partir des pièces écrites et des plans, nous établissons les plans d'exécution et nous les soumettons au visa. Lorsqu'il n'y a pas de bureau d'études, nous établissons nous-mêmes le dimensionnement.",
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
    related: ["/courant-fort/tgbt-distribution", "/courant-fort/mise-en-conformite", "/guides/cfo-cfa", "/guides/tgbt"],
    published: "2026-12-13",
    updated: "2026-12-13",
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
      "Mesures et procès-verbaux après travaux, schémas remis à jour",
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
          "Lorsqu'il est utile, un relevé par thermographie infrarouge des tableaux en charge permet de localiser les connexions qui chauffent avant qu'elles ne cèdent.",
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
      {
        id: "apres",
        title: "Après les travaux",
        blocks: [
          "Les mesures sont refaites après intervention et consignées : isolement, continuité, prise de terre, déclenchement des différentiels. Vous disposez de procès-verbaux et de schémas à jour à présenter lors de la vérification suivante.",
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
        a: "Oui. Transmettez-nous le rapport : nous vérifions chaque observation sur place, nous proposons la solution correspondante et nous remettons, après travaux, les éléments qui permettent de justifier la levée.",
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
    related: ["/courant-fort/tgbt-distribution", "/courant-fort/electricite-industrielle-tertiaire", "/guides/tgbt"],
    published: "2026-12-13",
    updated: "2026-12-13",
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
        "CFO et CFA : définitions, ce que contient chaque lot, domaines de tension, interfaces entre lots, pièces du marché et réception. Guide pour maîtres d'ouvrage.",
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
                text: "Installations qui transportent de l'énergie pour faire fonctionner des récepteurs : éclairage, prises, moteurs, climatisation. Elles fonctionnent en basse tension (230 V et 400 V dans les bâtiments) et, en amont des grands sites, en moyenne tension.",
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
                ["Haute tension A (HTA, dite moyenne tension)", "De 1 000 V à 50 000 V", "Arrivée des grands sites, cellules et postes de transformation"],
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
              "liaison depuis le point de livraison ou le transformateur, TGBT et tableaux divisionnaires (voir notre [guide du TGBT](/guides/tgbt)) ;",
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
              "les plans d'implantation par niveau, les synoptiques de distribution courant fort et courant faible, les schémas des tableaux ;",
              "les notes de calcul (bilan de puissance, sections, éclairement) lorsqu'elles sont exigées.",
            ],
          },
          "En phase travaux, l'entreprise établit les plans d'exécution soumis au visa ; à la réception, elle remet le dossier des ouvrages exécutés (DOE) et les procès-verbaux d'essais.",
        ],
      },
      {
        id: "reception",
        title: "Essais et réception des deux lots",
        blocks: [
          {
            table: {
              caption: "Essais usuels à la réception",
              head: ["Lot", "Essais et vérifications"],
              rows: [
                ["Courants forts", "Continuité des conducteurs de protection, résistance d'isolement, mesure de la prise de terre, déclenchement des différentiels, fonctionnement des inverseurs et de l'éclairage de sécurité"],
                ["Courants faibles", "Recette du câblage informatique au testeur (longueur, affaiblissement, diaphonie), essais fonctionnels de la vidéosurveillance, du contrôle d'accès, de l'interphonie et de l'alarme"],
              ],
            },
          },
          "Pour le détail du câblage informatique et de sa recette, voir notre page [câblage informatique](/courant-faible/cablage-informatique).",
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
    related: ["/guides/tgbt", "/courant-fort/tgbt-distribution", "/courant-fort/electricite-industrielle-tertiaire"],
    published: "2026-12-13",
    updated: "2026-12-13",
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
          "Le TGBT est ce tableau de tête. Il se trouve dans un local technique, en aval du point de livraison du distributeur ou, sur les sites alimentés en moyenne tension, du transformateur. Tout le bâtiment en dépend : sa conception conditionne la sécurité, la continuité de service et la capacité d'évolution.",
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
    related: ["/courant-fort/tgbt-distribution", "/guides/cfo-cfa", "/courant-fort/mise-en-conformite"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
];
