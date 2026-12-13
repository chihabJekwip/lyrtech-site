import type { ContentPage } from "../types.ts";

/** Cocon courant faible : professionnels et particuliers */
export const courantFaiblePages: ContentPage[] = [
  {
    path: "/courant-faible/installation-camera-surveillance",
    cocon: "courant-faible",
    kind: "prestation",
    name: "Installation de caméras de surveillance",
    summary: "Étude, pose, câblage et mise en service de systèmes de vidéosurveillance IP pour villas, immeubles et entreprises.",
    keyword: "installateur caméra de surveillance",
    audience: "Professionnels et particuliers",
    serviceType: "Installation de vidéosurveillance",
    seo: {
      title: "Installateur de caméras de surveillance au Maroc",
      description:
        "Installation de caméras de surveillance IP pour villas, immeubles, commerces et entreprises : étude sur place, câblage PoE, enregistreur, accès à distance.",
    },
    h1: "Installation de caméras de surveillance",
    lead:
      "Un système de vidéosurveillance utile se conçoit à partir de ce qu'il doit permettre de voir : détecter une présence, reconnaître une personne ou lire une plaque. Lyrtech étudie chaque emplacement sur place, installe des caméras IP alimentées par le câble réseau (PoE), dimensionne l'enregistrement et sécurise l'accès à distance.",
    essentials: [
      "Implantation décidée sur place, caméra par caméra, selon l'objectif de chaque vue",
      "Caméras IP alimentées en PoE : un seul câble par caméra pour l'image et l'alimentation",
      "Enregistreur et disques dimensionnés sur la durée de conservation voulue",
      "Accès à distance chiffré, un compte par utilisateur, réseau de sûreté séparé",
    ],
    sections: [
      {
        id: "objectif",
        title: "Partir de l'objectif de chaque caméra",
        blocks: [
          "La question n'est pas « combien de caméras ? » mais « que doit-on pouvoir voir, et où ? ». La norme de vidéosurveillance CEI 62676-4 formalise cette approche par niveaux de détail, exprimés en pixels par mètre sur la cible :",
          {
            table: {
              caption: "Niveaux de détail de la norme CEI 62676-4 (méthode DORI)",
              head: ["Objectif", "Densité minimale sur la cible", "Ce que l'on obtient"],
              rows: [
                ["Détection", "25 pixels par mètre", "Savoir qu'une personne ou un véhicule est présent"],
                ["Observation", "62,5 pixels par mètre", "Suivre une action, distinguer des vêtements"],
                ["Reconnaissance", "125 pixels par mètre", "Reconnaître une personne déjà connue"],
                ["Identification", "250 pixels par mètre", "Identifier une personne inconnue sans ambiguïté"],
              ],
            },
          },
          "Une caméra grand angle qui couvre tout un parking détecte, mais n'identifie personne. À l'inverse, une caméra placée à l'entrée, cadrée serré à hauteur de visage, identifie chaque personne qui passe. Un bon système combine les deux.",
        ],
      },
      {
        id: "materiel",
        title: "Choisir les caméras et l'enregistrement",
        blocks: [
          {
            defs: [
              { term: "Forme", text: "Dôme pour les plafonds et les zones exposées au vandalisme, tube (bullet) pour les façades et les longues portées, caméra orientable motorisée pour les grands espaces surveillés en direct." },
              { term: "Résolution et objectif", text: "La résolution seule ne suffit pas : c'est le couple résolution et angle de vue qui donne la densité de pixels sur la cible. Un objectif varifocal permet d'ajuster le cadrage à la pose." },
              { term: "Vision de nuit", text: "Projecteurs infrarouges intégrés, ou capteurs capables de garder la couleur en faible lumière ; leur portée réelle se vérifie sur place, de nuit." },
              { term: "Contre-jour", text: "Une entrée vitrée ou un portail face au soleil exige une caméra à large plage dynamique (WDR) pour ne pas obtenir des silhouettes noires." },
              { term: "Extérieur", text: "Boîtier étanche, résistance aux chocs, fixation et passage de câble protégés." },
              { term: "Enregistreur", text: "Un enregistreur réseau (NVR) reçoit les flux, les compresse et les enregistre. La compression H.265 réduit l'espace disque nécessaire par rapport au H.264." },
            ],
          },
        ],
      },
      {
        id: "cablage",
        title: "Câblage et alimentation : la partie invisible",
        blocks: [
          "Chaque caméra IP est reliée par un câble réseau catégorie 6 à un commutateur PoE, qui lui fournit à la fois la liaison de données et l'alimentation. Les normes PoE (IEEE 802.3af, 802.3at et 802.3bt) fixent la puissance disponible par port : le commutateur est choisi sur la consommation totale des caméras, projecteurs infrarouges compris.",
          "La longueur d'une liaison cuivre est limitée à 100 mètres ; au-delà, on utilise de la fibre optique et un commutateur déporté. L'enregistreur, les commutateurs et le routeur sont regroupés dans une baie, protégés par un onduleur pour que l'enregistrement continue pendant une coupure. Les règles de ce câblage sont détaillées sur notre page [câblage informatique](/courant-faible/cablage-informatique).",
        ],
      },
      {
        id: "stockage",
        title: "Combien de jours d'enregistrement ?",
        blocks: [
          "La capacité des disques dépend du nombre de caméras, de leur résolution, du nombre d'images par seconde, de la compression, du mode d'enregistrement (permanent ou sur détection) et de la durée de conservation voulue.",
          "Pour une entreprise ou une copropriété, la CNDP limite la conservation des images à trois mois au maximum. Notre [guide vidéosurveillance et CNDP](/guides/camera-surveillance-cndp) résume les règles applicables.",
        ],
      },
      {
        id: "securite",
        title: "Accès à distance et cybersécurité",
        blocks: [
          "Une caméra connectée à internet avec son mot de passe d'usine est une porte ouverte. Nos installations appliquent des règles simples :",
          {
            list: [
              "mots de passe personnels sur chaque appareil, jamais les identifiants d'usine ;",
              "un compte par utilisateur, avec des droits limités (consultation en direct, relecture, export) ;",
              "réseau des caméras séparé du réseau bureautique ou domestique ;",
              "accès distant par l'application du fabricant ou un tunnel chiffré, sans ouvrir les caméras directement sur internet ;",
              "micrologiciels mis à jour à la mise en service.",
            ],
          },
        ],
      },
      {
        id: "usages",
        title: "Villa, immeuble, commerce, site industriel",
        blocks: [
          {
            defs: [
              { term: "Villa", text: "Portail, accès piétons, façades, jardin et abords de piscine, avec alertes sur téléphone et, si besoin, couplage à l'[alarme anti-intrusion](/courant-faible/alarme) pour lever le doute à distance." },
              { term: "Immeuble", text: "Halls, ascenseurs, parkings et locaux poubelles, en lien avec l'[interphonie](/courant-faible/interphone-visiophone) et le [contrôle d'accès](/courant-faible/controle-d-acces)." },
              { term: "Commerce", text: "Entrée, caisses, réserves et quais de livraison, avec des vues de reconnaissance aux points de passage." },
              { term: "Site industriel ou logistique", text: "Périmètre, portails, quais et parkings, caméras longue portée et vision de nuit adaptée aux grands espaces." },
            ],
          },
          "Pour comprendre ce qui fait varier le budget d'un système, consultez notre [guide des prix de la vidéosurveillance](/courant-faible/prix-camera-surveillance).",
        ],
      },
      {
        id: "deroulement",
        title: "Déroulement d'une installation",
        blocks: [
          {
            ol: [
              "Visite : relevé des zones à couvrir, des distances, de l'éclairage de nuit et des passages de câbles possibles.",
              "Étude : plan d'implantation, objectif de chaque caméra, choix du matériel et de l'enregistrement, devis détaillé.",
              "Pose : câblage, fixation des caméras, installation de la baie et de l'onduleur.",
              "Réglage : cadrages, détection, enregistrement, comptes utilisateurs, accès à distance.",
              "Recette avec vous, de jour et de nuit, puis prise en main de l'application.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: "Combien de caméras faut-il pour une villa ?",
        a: "Cela dépend du nombre d'accès, de la taille du terrain et de ce que vous voulez voir. La visite permet de couvrir les accès et le périmètre avec le moins de caméras possible, en évitant les angles morts.",
      },
      {
        q: "Peut-on voir les caméras sur son téléphone ?",
        a: "Oui, en direct et en relecture, avec des alertes en cas de détection. L'accès est chiffré et chaque utilisateur a son propre compte.",
      },
      {
        q: "Caméras Wi-Fi ou caméras câblées ?",
        a: "Pour une installation durable, le câble reste préférable : il alimente la caméra et ne dépend pas de la qualité du Wi-Fi. Les caméras sans fil dépannent là où aucun câble ne peut passer.",
      },
      {
        q: "Pouvez-vous reprendre une installation existante ?",
        a: "Oui. Nous vérifions ce qui peut être conservé (câbles, caméras, enregistreur), puis nous complétons ou remplaçons seulement ce qui doit l'être.",
      },
      {
        q: "Faut-il déclarer les caméras ?",
        a: "Une entreprise ou une copropriété doit déclarer son système à la CNDP avant sa mise en service. Un particulier qui filme uniquement sa propriété n'a pas de formalité. Voir notre [guide CNDP](/guides/camera-surveillance-cndp).",
      },
    ],
    related: [
      "/courant-faible/prix-camera-surveillance",
      "/guides/camera-surveillance-cndp",
      "/courant-faible/alarme",
      "/courant-faible/controle-d-acces",
      "/courant-faible/cablage-informatique",
    ],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/courant-faible/prix-camera-surveillance",
    cocon: "courant-faible",
    kind: "guide-prix",
    name: "Prix d'une installation de vidéosurveillance",
    summary: "Ce qui fait varier le budget d'un système de caméras : nombre, type, câblage, enregistrement, accès à distance.",
    keyword: "pack caméra de surveillance maroc prix",
    audience: "Particuliers et professionnels",
    seo: {
      title: "Prix caméra de surveillance au Maroc : le guide",
      description:
        "Pack ou installation sur mesure : ce qui fait varier le prix d'un système de caméras de surveillance au Maroc, poste par poste, et comment comparer les devis.",
    },
    h1: "Prix d'une installation de caméras de surveillance : ce qui fait varier le budget",
    lead:
      "Le prix d'un système de vidéosurveillance dépend moins du prix d'une caméra que du nombre de vues nécessaires, du câblage à réaliser et de la durée d'enregistrement voulue. Ce guide détaille chaque poste d'un devis, explique la différence entre un pack et une installation étudiée, et donne les questions à poser pour comparer deux offres.",
    essentials: [
      "Le nombre de caméras découle des zones à couvrir et du niveau de détail voulu",
      "Le câblage (longueurs, passages, extérieurs) pèse souvent autant que le matériel",
      "La capacité des disques se calcule sur la durée de conservation des images",
      "Deux devis ne se comparent qu'à objectif, quantités et prestations identiques",
    ],
    sections: [
      {
        id: "pack",
        title: "Pack de caméras ou installation étudiée ?",
        blocks: [
          "Les packs vendus en ligne réunissent un enregistreur, quelques caméras identiques et des câbles de longueur fixe. Ils conviennent à une petite surface simple, sans contrainte particulière.",
          "Dès que les distances s'allongent, que l'éclairage de nuit est faible, qu'une entrée est en contre-jour ou que l'on doit reconnaître des visages, des caméras identiques montrent leurs limites : une vue trop large ne permet pas d'identifier, une caméra en contre-jour ne montre que des silhouettes. Une installation étudiée choisit chaque caméra pour sa vue. Le principe est expliqué sur notre page [installation de caméras de surveillance](/courant-faible/installation-camera-surveillance).",
        ],
      },
      {
        id: "postes",
        title: "Les postes d'un devis de vidéosurveillance",
        blocks: [
          {
            table: {
              caption: "Ce qui compose un devis et ce qui en fait varier le montant",
              head: ["Poste", "Ce qui fait varier le prix"],
              rows: [
                ["Caméras", "Nombre, forme (dôme, tube, motorisée), résolution, objectif fixe ou varifocal, vision de nuit, résistance aux chocs"],
                ["Enregistreur", "Nombre de voies, capacité de décodage, nombre de baies de disques"],
                ["Disques durs", "Nombre de caméras, résolution, images par seconde, enregistrement permanent ou sur détection, durée de conservation"],
                ["Commutateur PoE", "Nombre de ports et puissance totale nécessaire aux caméras"],
                ["Câblage", "Longueurs, passages en faux plafond, en goulotte ou en tranchée, traversées de murs, liaisons en fibre au-delà de 100 mètres"],
                ["Baie et onduleur", "Regroupement des équipements, autonomie souhaitée pendant une coupure"],
                ["Pose et réglage", "Hauteur des fixations, moyens d'accès (échafaudage, nacelle), cadrages, détection, comptes utilisateurs"],
                ["Accès à distance", "Configuration de l'application, comptes et droits, sécurisation du réseau"],
              ],
            },
          },
        ],
      },
      {
        id: "facteurs",
        title: "Les facteurs qui pèsent le plus",
        blocks: [
          { h3: "Le niveau de détail recherché" },
          "Détecter une présence demande peu de pixels ; identifier un visage en demande dix fois plus. Si l'objectif est d'identifier, il faut soit plus de résolution, soit des caméras supplémentaires cadrées serré aux points de passage.",
          { h3: "Le câblage" },
          "Dans une construction neuve, les câbles passent dans les gaines prévues. En rénovation, il faut trouver des cheminements discrets, parfois poser des goulottes ou creuser une tranchée vers un portail. C'est souvent le poste le plus variable d'un chantier à l'autre.",
          { h3: "La durée de conservation" },
          "Doubler la durée de conservation double la capacité de disque nécessaire. Pour une entreprise ou une copropriété, la conservation est limitée à trois mois par la CNDP : voir notre [guide vidéosurveillance et CNDP](/guides/camera-surveillance-cndp).",
          { h3: "Les conditions de nuit" },
          "Un jardin sans éclairage, une façade longue ou une zone éloignée exigent des caméras à vision de nuit plus performante ou un éclairage d'appoint.",
        ],
      },
      {
        id: "comparer",
        title: "Comparer deux devis",
        blocks: [
          "Deux devis au total très différent décrivent souvent deux installations différentes. Avant de comparer les montants, vérifiez :",
          {
            list: [
              "le nombre de caméras et l'objectif de chacune (détecter, reconnaître, identifier) ;",
              "les références exactes des caméras, de l'enregistreur et des disques ;",
              "la capacité de stockage et la durée d'enregistrement qu'elle permet ;",
              "le câblage inclus : longueurs, passages, fourniture des goulottes ou des fourreaux ;",
              "la présence d'un onduleur ;",
              "la configuration de l'accès à distance et la création des comptes ;",
              "la recette, la prise en main et la remise des identifiants administrateur.",
            ],
          },
        ],
      },
      {
        id: "devis",
        title: "Obtenir un devis précis",
        blocks: [
          "Un devis fiable suit une visite : les distances, les passages de câbles et l'éclairage de nuit ne se devinent pas sur une photo. Indiquez-nous les zones à surveiller et ce que vous voulez pouvoir voir ; nous vous remettons un devis détaillé poste par poste. Le système peut ensuite être complété par une [alarme anti-intrusion](/courant-faible/alarme).",
        ],
      },
    ],
    faq: [
      {
        q: "Un pack de caméras suffit-il pour une villa ?",
        a: "Pour une petite surface simple, parfois. Pour un terrain avec un portail éloigné, des zones sombres ou des entrées en contre-jour, des caméras choisies pour chaque vue donnent de meilleures images à budget comparable.",
      },
      {
        q: "Le prix comprend-il le câblage ?",
        a: "Il doit l'être, avec les longueurs et les modes de passage. C'est un point à vérifier dans toute offre, car le câblage varie beaucoup d'un chantier à l'autre.",
      },
      {
        q: "Peut-on commencer avec quelques caméras et compléter plus tard ?",
        a: "Oui, à condition de choisir dès le départ un enregistreur et un commutateur qui ont des voies et de la puissance en réserve.",
      },
      {
        q: "Faut-il prévoir un abonnement ?",
        a: "Pas pour enregistrer et consulter les images : l'enregistreur est chez vous. Un abonnement n'est nécessaire que si vous choisissez un stockage dans le cloud ou un service de télésurveillance.",
      },
    ],
    related: ["/courant-faible/installation-camera-surveillance", "/guides/camera-surveillance-cndp", "/courant-faible/alarme"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/courant-faible/interphone-visiophone",
    cocon: "courant-faible",
    kind: "prestation",
    name: "Interphone et visiophone",
    summary: "Interphones et visiophones pour villas et immeubles : platines de rue, moniteurs, ouverture à distance, renvoi d'appel.",
    keyword: "interphone prix maroc",
    audience: "Particuliers, syndics, promoteurs et entreprises",
    serviceType: "Installation d'interphone et de visiophone",
    seo: {
      title: "Interphone et visiophone : villa et immeuble",
      description:
        "Installation d'interphone et de visiophone pour villas, immeubles et bureaux au Maroc : platine de rue, moniteurs, renvoi sur smartphone, ce qui fait le prix.",
    },
    h1: "Interphone et visiophone pour villa et immeuble",
    lead:
      "Un visiophone relie l'entrée à l'intérieur : la platine de rue filme et appelle, le moniteur répond et ouvre la porte ou le portail. Lyrtech installe des systèmes deux fils ou IP pour les villas, les immeubles et les bureaux, avec renvoi d'appel sur smartphone et ouverture à distance.",
    essentials: [
      "Villa : platine au portail, un ou plusieurs moniteurs, ouverture du portail et de la porte piétonne",
      "Immeuble : platine à défilement ou clavier, moniteur par logement, intégration du contrôle d'accès",
      "Technologie deux fils pour réutiliser un câblage existant, IP pour les installations neuves et étendues",
      "Renvoi d'appel sur smartphone : répondre et ouvrir même en déplacement",
    ],
    sections: [
      {
        id: "composition",
        title: "Ce que comprend un système de visiophonie",
        blocks: [
          {
            defs: [
              { term: "Platine de rue", text: "Bouton ou clavier d'appel, caméra, micro et haut-parleur, dans un boîtier conçu pour l'extérieur et résistant au vandalisme." },
              { term: "Moniteur intérieur", text: "Écran pour voir le visiteur, lui parler et ouvrir. Plusieurs moniteurs peuvent être installés dans une même maison." },
              { term: "Commande d'ouverture", text: "Gâche électrique ou ventouse sur la porte piétonne, contact vers la motorisation du portail." },
              { term: "Alimentation", text: "Alimentation dédiée dans le tableau ou la baie, dimensionnée sur le nombre de postes." },
              { term: "Application", text: "Sur les systèmes connectés, l'appel est renvoyé sur smartphone pour répondre et ouvrir à distance." },
            ],
          },
        ],
      },
      {
        id: "technologies",
        title: "Deux fils ou IP ?",
        blocks: [
          {
            table: {
              caption: "Comparaison des deux technologies",
              head: ["Critère", "Deux fils", "IP"],
              rows: [
                ["Câblage", "Une simple paire, souvent réutilisable en rénovation", "Câble réseau catégorie 6, alimentation PoE possible"],
                ["Étendue", "Adaptée à la villa et au petit immeuble", "Adaptée aux grands ensembles et aux sites multiples"],
                ["Intégration", "Fonctions de base, renvoi d'appel via une passerelle", "Intégration native au réseau, à la vidéosurveillance et au contrôle d'accès"],
                ["Évolution", "Limitée par le bus du fabricant", "Ajout de postes sur le réseau existant"],
              ],
            },
          },
          "En rénovation, le deux fils évite souvent de tirer de nouveaux câbles. En construction neuve, l'IP s'appuie sur le [câblage informatique](/courant-faible/cablage-informatique) du bâtiment et s'étend facilement.",
        ],
      },
      {
        id: "villa",
        title: "Visiophone de villa",
        blocks: [
          "Dans une villa, la platine est souvent installée au portail, loin de la maison. Le câblage entre les deux est le point à étudier : fourreau existant, tranchée, ou liaison sans fil lorsqu'aucun passage n'est possible.",
          {
            list: [
              "ouverture séparée de la porte piétonne et du portail motorisé ;",
              "moniteurs dans le séjour, la cuisine et à l'étage ;",
              "mémoire des appels en absence, avec photo du visiteur ;",
              "renvoi sur smartphone pour ouvrir à un livreur ou à un proche en votre absence ;",
              "couplage avec les [caméras de surveillance](/courant-faible/installation-camera-surveillance) pour voir l'entrée à tout moment.",
            ],
          },
        ],
      },
      {
        id: "immeuble",
        title: "Interphonie d'immeuble",
        blocks: [
          "Dans un immeuble, l'interphonie se conçoit avec le [contrôle d'accès](/courant-faible/controle-d-acces) : les résidents entrent avec un badge, les visiteurs appellent depuis la platine.",
          {
            list: [
              "platine à défilement de noms ou à clavier, adaptée au nombre de logements ;",
              "moniteur ou combiné dans chaque logement, câblé depuis la colonne montante ;",
              "poste de gardien ou de conciergerie le cas échéant ;",
              "lecteur de badges intégré à la platine pour les résidents ;",
              "gestion des noms et des badges simple pour le syndic.",
            ],
          },
        ],
      },
      {
        id: "prix",
        title: "Ce qui fait varier le prix d'un interphone",
        blocks: [
          "Le budget d'un système de visiophonie dépend de quelques paramètres, à préciser avant de comparer les offres :",
          {
            list: [
              "le nombre de logements ou de postes intérieurs ;",
              "la technologie (deux fils ou IP) et la taille des moniteurs ;",
              "la platine : nombre de boutons ou clavier, lecteur de badges, matériau et résistance au vandalisme ;",
              "le renvoi d'appel sur smartphone ;",
              "la distance et les passages entre la platine et les postes, en particulier jusqu'à un portail éloigné ;",
              "le type de verrouillage à commander (gâche, ventouse, portail motorisé).",
            ],
          },
          "Nous chiffrons après une visite, poste par poste, pour que le devis corresponde à l'installation réelle.",
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on remplacer un ancien interphone sans refaire le câblage ?",
        a: "Souvent, oui. Les systèmes deux fils réutilisent une paire existante. La visite permet de vérifier l'état et la continuité des câbles en place.",
      },
      {
        q: "Peut-on ouvrir le portail depuis son téléphone ?",
        a: "Oui, avec un visiophone connecté : l'appel est renvoyé sur l'application, vous voyez le visiteur, vous lui parlez et vous ouvrez.",
      },
      {
        q: "Installez-vous l'interphonie d'immeubles neufs ?",
        a: "Oui. Nous étudions l'interphonie avec le contrôle d'accès et la vidéosurveillance des parties communes, en coordination avec le lot électricité.",
      },
      {
        q: "Combien de moniteurs peut-on installer dans une maison ?",
        a: "Plusieurs, selon le système choisi. On place en général un moniteur dans la pièce de vie et un à l'étage, et le renvoi sur smartphone complète l'ensemble.",
      },
    ],
    related: ["/courant-faible/controle-d-acces", "/courant-faible/installation-camera-surveillance", "/courant-faible/cablage-informatique"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/courant-faible/controle-d-acces",
    cocon: "courant-faible",
    kind: "prestation",
    name: "Contrôle d'accès",
    summary: "Badges, claviers et lecteurs, verrouillage des portes et gestion des droits par horaire et par zone.",
    keyword: "contrôle d'accès",
    audience: "Entreprises, immeubles, établissements et sites industriels",
    serviceType: "Installation de contrôle d'accès",
    seo: {
      title: "Contrôle d'accès : badges, lecteurs et serrures",
      description:
        "Installation de contrôle d'accès pour entreprises, immeubles et sites industriels au Maroc : lecteurs de badges, verrouillage, droits par zone et horaire.",
    },
    h1: "Contrôle d'accès : qui entre, où et quand",
    lead:
      "Un système de contrôle d'accès décide, porte par porte, qui peut entrer et à quelle heure, et garde la trace de chaque passage. Lyrtech installe lecteurs, contrôleurs et verrouillages, configure les droits et raccorde le système à l'interphonie, à la vidéosurveillance et à la sécurité incendie du bâtiment.",
    essentials: [
      "Un badge perdu se désactive en un clic, sans changer de serrure",
      "Droits par personne, par porte et par plage horaire, journal de tous les passages",
      "Choix du badge selon le niveau de sécurité : les badges anciens se copient facilement",
      "Issues de secours déverrouillées automatiquement en cas d'alarme incendie",
    ],
    sections: [
      {
        id: "composants",
        title: "Les composants d'un contrôle d'accès",
        blocks: [
          {
            defs: [
              { term: "Identifiant", text: "Badge, carte, porte-clés, code, smartphone ou caractéristique biométrique : ce que présente l'utilisateur." },
              { term: "Lecteur", text: "Installé à côté de la porte, il lit l'identifiant et le transmet au contrôleur." },
              { term: "Contrôleur", text: "Il décide d'ouvrir ou non selon les droits enregistrés, et garde l'historique, même si le réseau est coupé." },
              { term: "Verrouillage", text: "Gâche électrique, ventouse électromagnétique ou serrure motorisée, choisie selon la porte et l'usage." },
              { term: "Sortie et surveillance", text: "Bouton de sortie, contact de position de la porte pour détecter une porte forcée ou restée ouverte." },
              { term: "Logiciel", text: "Gestion des utilisateurs, des droits et des horaires, consultation des événements." },
            ],
          },
        ],
      },
      {
        id: "badges",
        title: "Choisir la technologie d'identification",
        blocks: [
          {
            table: {
              caption: "Technologies d'identification courantes",
              head: ["Technologie", "Avantage", "Limite"],
              rows: [
                ["Badge 125 kHz", "Économique, très répandu", "Se copie facilement : à réserver aux usages peu sensibles"],
                ["Badge 13,56 MHz chiffré (type MIFARE DESFire)", "Échanges chiffrés, copie très difficile", "Lecteurs et badges compatibles à prévoir"],
                ["Code clavier", "Aucun support à distribuer", "Le code se transmet ; à combiner avec un badge pour les zones sensibles"],
                ["Smartphone", "Droits envoyés à distance, pas de badge à gérer", "Dépend du téléphone de l'utilisateur"],
                ["Biométrie", "L'identifiant ne se prête pas", "Données personnelles sensibles : formalités CNDP à vérifier avant le déploiement"],
              ],
            },
          },
        ],
      },
      {
        id: "securite-incendie",
        title: "Sécurité des personnes et issues de secours",
        blocks: [
          "Une porte contrôlée ne doit jamais empêcher l'évacuation. Sur les issues de secours, le verrouillage est à manque de courant (il libère la porte en cas de coupure), il est déverrouillé par l'alarme incendie et complété par un boîtier de déverrouillage d'urgence. Ces asservissements se définissent avec le lot électricité et le lot sécurité incendie, comme expliqué dans notre [guide CFO/CFA](/guides/cfo-cfa).",
        ],
      },
      {
        id: "usages",
        title: "Applications courantes",
        blocks: [
          {
            defs: [
              { term: "Bureaux et sièges", text: "Entrée principale, plateaux, salle serveurs, archives et direction, avec des horaires par service." },
              { term: "Immeubles résidentiels", text: "Halls, parkings, locaux communs, en lien avec l'[interphone et le visiophone](/courant-faible/interphone-visiophone)." },
              { term: "Sites industriels et logistiques", text: "Accès du personnel, zones à risques, magasins et quais, accès des véhicules." },
              { term: "Établissements recevant du public", text: "Locaux techniques et zones réservées au personnel." },
            ],
          },
          "Chaque passage refusé ou chaque porte forcée peut déclencher l'enregistrement d'une [caméra de surveillance](/courant-faible/installation-camera-surveillance) placée sur la porte.",
        ],
      },
      {
        id: "infrastructure",
        title: "Câblage et alimentation",
        blocks: [
          "Les contrôleurs sont reliés au réseau du bâtiment et alimentés depuis une alimentation secourue, pour que les portes restent gérées pendant une coupure. Les câbles entre lecteur, contrôleur et verrou passent dans des cheminements protégés, côté sécurisé de la porte. Le réseau qui les relie suit les règles de notre page [câblage informatique](/courant-faible/cablage-informatique).",
        ],
      },
    ],
    faq: [
      {
        q: "Que faire quand un badge est perdu ?",
        a: "Il est désactivé dans le logiciel en quelques secondes. Aucune serrure n'est à changer, et un nouveau badge est attribué à la personne.",
      },
      {
        q: "Peut-on limiter l'accès à certaines heures ?",
        a: "Oui. Chaque personne ou groupe reçoit des droits par porte et par plage horaire : jours ouvrés, week-end, horaires d'équipe.",
      },
      {
        q: "Le système fonctionne-t-il en cas de coupure de courant ?",
        a: "Les contrôleurs sont alimentés par une alimentation secourue. Sur les issues de secours, le verrouillage est conçu pour libérer la porte en cas de coupure, afin de ne jamais bloquer une évacuation.",
      },
      {
        q: "Peut-on garder un historique des passages ?",
        a: "Oui. Le contrôleur enregistre chaque passage autorisé ou refusé. Lorsque ces données concernent des salariés, leur usage relève de la loi 09-08 sur la protection des données personnelles.",
      },
    ],
    related: ["/courant-faible/interphone-visiophone", "/courant-faible/installation-camera-surveillance", "/courant-faible/cablage-informatique"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/courant-faible/cablage-informatique",
    cocon: "courant-faible",
    kind: "prestation",
    name: "Câblage informatique et Wi-Fi",
    summary: "Câblage structuré cuivre et fibre, baies de brassage, recette des liens et Wi-Fi professionnel.",
    keyword: "câblage réseau",
    audience: "Entreprises, promoteurs et bâtiments tertiaires",
    serviceType: "Câblage informatique structuré et réseau Wi-Fi",
    seo: {
      title: "Câblage réseau informatique et Wi-Fi d'entreprise",
      description:
        "Câblage réseau informatique structuré catégorie 6 et 6A, fibre optique, baies de brassage, recette au testeur et Wi-Fi professionnel. Partout au Maroc.",
    },
    h1: "Câblage réseau informatique et Wi-Fi",
    lead:
      "Le câblage informatique structuré relie chaque prise réseau, caméra, borne Wi-Fi et équipement à une baie de brassage, selon une topologie en étoile normalisée. Lyrtech pose, raccorde, repère et teste chaque lien : en catégorie 6A, une liaison cuivre transporte jusqu'à 10 Gbit/s sur 100 mètres.",
    essentials: [
      "Topologie en étoile : chaque prise a son câble jusqu'à la baie",
      "Cuivre catégorie 6 ou 6A pour les postes, fibre optique entre les baies",
      "Repérage identique sur la prise, le panneau de brassage et le plan",
      "Recette de chaque lien au testeur et rapport remis à la réception",
    ],
    sections: [
      {
        id: "principe",
        title: "Le principe du câblage structuré",
        blocks: [
          "Un câblage structuré suit les normes ISO/CEI 11801 et TIA-568 : il est indépendant des équipements qui s'y raccordent. Une même prise sert demain à un ordinateur, un téléphone IP, une caméra ou une borne Wi-Fi ; il suffit de changer le cordon dans la baie.",
          {
            defs: [
              { term: "Câblage horizontal", text: "Un câble par prise, de la prise murale au panneau de brassage de la baie d'étage. La liaison permanente est limitée à 90 mètres, et le canal complet, cordons compris, à 100 mètres." },
              { term: "Rocade", text: "La liaison entre les baies d'étage et la baie principale, en fibre optique ou en cuivre selon les distances et les débits." },
              { term: "Baie de brassage", text: "Armoire 19 pouces qui regroupe les panneaux de brassage, les commutateurs, l'onduleur et les équipements actifs." },
            ],
          },
        ],
      },
      {
        id: "supports",
        title: "Choisir le support : catégorie 6, 6A ou fibre",
        blocks: [
          {
            table: {
              caption: "Supports courants en câblage de bâtiment",
              head: ["Support", "Débit et distance", "Usage"],
              rows: [
                ["Cuivre catégorie 6", "1 Gbit/s sur 100 m, 10 Gbit/s sur des distances plus courtes", "Postes de travail, caméras, téléphonie"],
                ["Cuivre catégorie 6A", "10 Gbit/s sur 100 m", "Bornes Wi-Fi récentes, liens à fort débit, durabilité"],
                ["Fibre multimode (OM3, OM4)", "Plusieurs dizaines de Gbit/s sur quelques centaines de mètres", "Rocades à l'intérieur d'un bâtiment"],
                ["Fibre monomode (OS2)", "Très longues distances", "Liaisons entre bâtiments, sites étendus"],
              ],
            },
          },
          "Pour une installation destinée à durer, la catégorie 6A est le choix le plus sûr pour les bornes Wi-Fi et les liens qui monteront en débit.",
        ],
      },
      {
        id: "pose",
        title: "Une pose qui respecte le câble",
        blocks: [
          {
            list: [
              "cheminements séparés des câbles d'énergie, croisements à angle droit (voir notre [guide CFO/CFA](/guides/cfo-cfa)) ;",
              "rayons de courbure et efforts de tirage respectés ;",
              "pas d'écrasement par des colliers trop serrés ;",
              "réserve de câble en baie et en boîte pour les reprises ;",
              "repérage identique sur la prise, le câble, le panneau et le plan.",
            ],
          },
        ],
      },
      {
        id: "recette",
        title: "Recette et certification des liens",
        blocks: [
          "Un lien qui « marche » à l'installation peut ne pas tenir le débit prévu. Chaque liaison est donc mesurée au testeur de certification : schéma de câblage, longueur, affaiblissement, diaphonie. Le rapport de recette, lien par lien, est remis avec les plans à la réception.",
        ],
      },
      {
        id: "wifi",
        title: "Wi-Fi professionnel et résidentiel",
        blocks: [
          "Un Wi-Fi fiable ne s'obtient pas avec un routeur plus puissant, mais avec plusieurs bornes bien placées, reliées par câble et alimentées en PoE.",
          {
            list: [
              "relevé des locaux : surfaces, matériaux, nombre d'utilisateurs par zone ;",
              "placement des bornes pour une couverture continue, y compris les extérieurs ;",
              "réseaux séparés pour le personnel, les invités et les équipements ;",
              "gestion centralisée des bornes et passage d'une borne à l'autre sans coupure ;",
              "vérification de la couverture à la mise en service.",
            ],
          },
          "Le même réseau accueille les [caméras de surveillance](/courant-faible/installation-camera-surveillance), le [contrôle d'accès](/courant-faible/controle-d-acces) et l'interphonie IP, sur des réseaux virtuels séparés.",
        ],
      },
      {
        id: "baie",
        title: "La baie, cœur du réseau",
        blocks: [
          "La baie est placée dans un local ventilé, accessible et protégé. Elle reçoit un onduleur dimensionné pour tenir les équipements essentiels pendant une coupure, et une alimentation dédiée depuis le tableau électrique, prévue avec le lot courant fort.",
        ],
      },
    ],
    faq: [
      {
        q: "Catégorie 6 ou 6A ?",
        a: "La catégorie 6 suffit pour les postes de travail en 1 Gbit/s. La 6A garantit 10 Gbit/s sur 100 mètres et convient mieux aux bornes Wi-Fi récentes et aux bâtiments appelés à durer.",
      },
      {
        q: "Combien de prises prévoir par poste de travail ?",
        a: "Cela dépend des usages : ordinateur, téléphone IP, imprimante, écran de salle. Nous le définissons avec vous lors de l'étude, en gardant une réserve pour les réaménagements.",
      },
      {
        q: "Fournissez-vous un rapport de tests ?",
        a: "Oui. Chaque lien est mesuré au testeur de certification et le rapport est remis avec les plans de repérage.",
      },
      {
        q: "Pouvez-vous reprendre un câblage existant désorganisé ?",
        a: "Oui. Nous identifions les liens, testons ceux qui peuvent être conservés, remettons la baie en ordre et refaisons le repérage.",
      },
      {
        q: "Le Wi-Fi peut-il couvrir une grande villa et son jardin ?",
        a: "Oui, avec des bornes intérieures et extérieures reliées par câble. Le passage de l'une à l'autre se fait sans coupure.",
      },
    ],
    related: ["/courant-faible/installation-camera-surveillance", "/courant-faible/controle-d-acces", "/courant-faible/interphone-visiophone"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/courant-faible/alarme",
    cocon: "courant-faible",
    kind: "prestation",
    name: "Alarme anti-intrusion",
    summary: "Centrale, détecteurs, contacts d'ouverture et sirènes, avec alertes sur téléphone.",
    keyword: "alarme maison",
    audience: "Particuliers, commerces et bureaux",
    serviceType: "Installation d'alarme anti-intrusion",
    seo: {
      title: "Alarme maison et villa : installation au Maroc",
      description:
        "Installation d'alarme anti-intrusion pour maisons, villas, commerces et bureaux au Maroc : détecteurs, sirènes, alertes sur téléphone, levée de doute vidéo.",
    },
    h1: "Alarme anti-intrusion pour maison, villa et local professionnel",
    lead:
      "Une alarme anti-intrusion détecte une intrusion, dissuade par la sirène et vous alerte immédiatement sur votre téléphone. Lyrtech conçoit la protection zone par zone, avec des détecteurs adaptés à chaque pièce, une mise en service partielle pour la nuit et, si vous le souhaitez, une levée de doute par les caméras.",
    essentials: [
      "Protection en deux couches : les ouvertures d'abord, l'intérieur ensuite",
      "Mode nuit : le rez-de-chaussée est protégé pendant que vous dormez à l'étage",
      "Alertes sur téléphone par réseau internet et réseau mobile",
      "Couplage possible aux caméras pour vérifier une alerte à distance",
    ],
    sections: [
      {
        id: "composition",
        title: "Les éléments d'un système d'alarme",
        blocks: [
          {
            defs: [
              { term: "Centrale", text: "Le cerveau du système : elle reçoit les détecteurs, déclenche les sirènes et transmet les alertes." },
              { term: "Contacts d'ouverture", text: "Sur les portes, fenêtres et baies, ils détectent l'intrusion avant l'entrée dans la maison." },
              { term: "Détecteurs de mouvement", text: "Volumétriques à l'intérieur, adaptés aux animaux domestiques si nécessaire ; détecteurs extérieurs pour les jardins et terrasses." },
              { term: "Sirènes", text: "Intérieure pour dissuader, extérieure pour alerter le voisinage." },
              { term: "Claviers et badges", text: "Pour mettre en service et à l'arrêt, en complément de l'application." },
              { term: "Transmission", text: "Par internet et par réseau mobile en secours, pour que l'alerte parte même si la ligne est coupée." },
            ],
          },
        ],
      },
      {
        id: "zones",
        title: "Concevoir la protection zone par zone",
        blocks: [
          "Une bonne alarme se conçoit en couches. Les contacts d'ouverture protègent l'enveloppe du bâtiment ; les détecteurs intérieurs couvrent les passages obligés ; les détecteurs extérieurs, plus délicats à régler, signalent une présence avant toute effraction.",
          "Les zones sont ensuite regroupées en modes : protection totale en votre absence, protection partielle la nuit (rez-de-chaussée et extérieurs), zones toujours actives pour un local technique ou une réserve.",
        ],
      },
      {
        id: "filaire-radio",
        title: "Filaire ou sans fil ?",
        blocks: [
          {
            table: {
              caption: "Alarme filaire ou sans fil",
              head: ["Critère", "Filaire", "Sans fil"],
              rows: [
                ["Pose", "Câbles à passer, idéal en construction", "Rapide, idéale en rénovation"],
                ["Entretien", "Pas de piles dans les détecteurs", "Piles à remplacer périodiquement"],
                ["Fiabilité", "Insensible aux perturbations radio", "Liaisons radio supervisées et chiffrées sur les systèmes sérieux"],
              ],
            },
          },
          "Les systèmes hybrides combinent les deux : filaire là où les câbles passent, radio pour compléter.",
        ],
      },
      {
        id: "video",
        title: "Alarme et caméras : vérifier avant d'agir",
        blocks: [
          "Une alerte reçue loin de chez soi pose toujours la même question : intrusion réelle ou fausse alarme ? Couplée à la [vidéosurveillance](/courant-faible/installation-camera-surveillance), l'alarme envoie avec l'alerte les images de la zone concernée. Vous vérifiez en quelques secondes. Si vous avez souscrit un contrat de télésurveillance, la centrale peut aussi transmettre les alertes à votre prestataire.",
        ],
      },
      {
        id: "pro",
        title: "Commerces et bureaux",
        blocks: [
          "Pour un local professionnel, l'alarme se combine avec le [contrôle d'accès](/courant-faible/controle-d-acces) : la mise à l'arrêt se fait au badge des personnes autorisées, et l'historique indique qui a désactivé le système et à quelle heure.",
        ],
      },
    ],
    faq: [
      {
        q: "Mes animaux vont-ils déclencher l'alarme ?",
        a: "Des détecteurs adaptés aux animaux domestiques existent. Leur choix et leur orientation se décident à la visite, selon la taille des animaux et les pièces auxquelles ils ont accès.",
      },
      {
        q: "Peut-on activer l'alarme la nuit en restant à la maison ?",
        a: "Oui. Le mode partiel protège les ouvertures et le rez-de-chaussée pendant que les chambres restent libres.",
      },
      {
        q: "Que se passe-t-il si internet est coupé ?",
        a: "La centrale transmet les alertes par le réseau mobile en secours, et elle continue de fonctionner sur batterie en cas de coupure de courant.",
      },
      {
        q: "L'alarme peut-elle être reliée aux caméras ?",
        a: "Oui. En cas de déclenchement, vous recevez les images de la zone concernée pour vérifier l'alerte avant d'agir.",
      },
    ],
    related: ["/courant-faible/installation-camera-surveillance", "/courant-faible/prix-camera-surveillance", "/courant-faible/controle-d-acces"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/guides/camera-surveillance-cndp",
    cocon: "courant-faible",
    kind: "guide",
    name: "Vidéosurveillance et CNDP",
    summary: "Déclaration, affichage, emplacement des caméras et durée de conservation : les règles publiées par la CNDP.",
    keyword: "cndp caméra de surveillance",
    audience: "Entreprises, syndics de copropriété et particuliers",
    seo: {
      title: "Caméra de surveillance et CNDP : les règles",
      description:
        "Vidéosurveillance au Maroc : quand déclarer ses caméras à la CNDP, formulaire, affichage obligatoire, zones interdites, conservation des images (3 mois).",
    },
    h1: "Caméras de surveillance et CNDP : ce que dit la règle",
    lead:
      "Au Maroc, les images de vidéosurveillance qui permettent d'identifier des personnes sont des données personnelles protégées par la loi 09-08. Une entreprise ou une copropriété doit déclarer son système à la CNDP avant sa mise en service, informer les personnes filmées et ne pas conserver les images plus de trois mois ; un particulier qui filme uniquement sa propre maison n'a pas de formalité.",
    essentials: [
      "Entreprises et copropriétés : déclaration préalable à la CNDP (formulaire F-114)",
      "Affichage obligatoire à l'entrée, avec le numéro de déclaration",
      "Conservation des images limitée à trois mois",
      "Particuliers chez eux : pas de formalité, mais ni voie publique ni voisins filmés",
    ],
    sections: [
      {
        id: "cadre",
        title: "Le cadre : la loi 09-08 et la CNDP",
        blocks: [
          "La loi 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel s'applique à la vidéosurveillance dès que les images permettent d'identifier des personnes. La Commission nationale de contrôle de la protection des données à caractère personnel (CNDP) veille à son application et publie des fiches pratiques par situation.",
          "Ce guide résume les fiches de la CNDP consacrées à la vidéosurveillance dans les lieux de travail et dans les immeubles en copropriété. Il ne remplace pas la lecture des textes : la CNDP a engagé en 2025 des consultations en vue d'une nouvelle délibération sur la vidéosurveillance, et les règles peuvent évoluer. Vérifiez la version en vigueur sur le site cndp.ma avant toute déclaration.",
        ],
      },
      {
        id: "particuliers",
        title: "Particuliers : filmer sa propre maison",
        blocks: [
          "Un particulier peut installer des caméras dans sa propre habitation sans formalité auprès de la CNDP. Deux conditions : les caméras ne doivent filmer ni la voie publique ni les propriétés voisines, et elles ne doivent pas porter atteinte à la vie privée des voisins.",
          "En pratique, l'orientation et le cadrage des caméras extérieures d'une villa sont réglés pour rester dans les limites du terrain. Des masques de confidentialité, réglés dans l'enregistreur, permettent de noircir une partie de l'image lorsqu'un cadrage déborde.",
        ],
      },
      {
        id: "entreprises",
        title: "Entreprises : vidéosurveillance sur le lieu de travail",
        blocks: [
          { h3: "La formalité" },
          "L'organisme qui installe des caméras sur son lieu de travail doit déposer une déclaration préalable auprès de la CNDP, avec le formulaire F-114 disponible sur son site. Le dossier comprend un modèle du pictogramme d'information et un document justifiant le pouvoir du signataire. Un transfert des images à l'étranger doit être signalé à l'avance.",
          { h3: "Où placer les caméras" },
          "Les caméras servent à la sécurité des biens et des personnes. Selon la fiche de la CNDP, elles peuvent filmer notamment les entrées et sorties, les voies de circulation, les entrepôts, les parkings, les zones situées face aux coffres et les locaux techniques. Elles ne doivent pas servir à surveiller les salariés, ni filmer les lieux de culte, les locaux syndicaux, les toilettes, les salles de réunion ou les espaces de pause.",
          { h3: "Le sous-traitant" },
          "Lorsqu'un prestataire intervient sur le système (installation, maintenance, accès à distance), un contrat doit garantir la confidentialité et la sécurité des images.",
        ],
      },
      {
        id: "coproprietes",
        title: "Copropriétés : les parties communes",
        blocks: [
          "Les caméras installées dans les parties communes d'un immeuble (entrées, sorties, escaliers, parkings) relèvent d'une déclaration préalable à la CNDP, en général portée par le syndic. D'après la fiche de la CNDP :",
          {
            list: [
              "si l'immeuble a un syndic, le dossier comprend une autorisation du syndic et le procès-verbal de l'assemblée générale montrant l'accord d'au moins trois quarts des copropriétaires ;",
              "sans syndic, il faut une procuration des copropriétaires détenant la majorité absolue désignant le responsable, et un document attestant l'accord d'au moins trois quarts des copropriétaires ;",
              "les caméras ne doivent filmer ni l'intérieur des logements, ni les propriétés voisines, ni la voie publique au-delà du strict nécessaire.",
            ],
          },
          "L'interphonie et le contrôle d'accès des halls se conçoivent en même temps : voir notre page [interphone et visiophone](/courant-faible/interphone-visiophone).",
        ],
      },
      {
        id: "affichage",
        title: "L'affichage obligatoire",
        blocks: [
          "Les personnes filmées doivent être informées par une affiche ou un pictogramme placé à l'entrée. Il indique de façon lisible :",
          {
            list: [
              "l'identité du responsable (l'entreprise ou le syndic) ;",
              "le fait que le lieu est placé sous vidéosurveillance ;",
              "la finalité : la sécurité des biens et des personnes ;",
              "les coordonnées permettant d'exercer les droits d'accès, de rectification et d'opposition ;",
              "le numéro du récépissé de déclaration délivré par la CNDP.",
            ],
          },
        ],
      },
      {
        id: "conservation",
        title: "Conservation et sécurité des images",
        blocks: [
          "Les images ne doivent pas être conservées plus de trois mois. L'enregistreur est réglé pour écraser automatiquement les enregistrements plus anciens, et la capacité des disques est dimensionnée en conséquence.",
          "Le responsable doit aussi protéger les images contre la destruction, l'altération et l'accès de tiers non autorisés : comptes personnels, droits limités, enregistreur dans un local fermé, accès distant chiffré. Ces règles techniques sont celles que nous appliquons sur nos [installations de caméras de surveillance](/courant-faible/installation-camera-surveillance).",
        ],
      },
      {
        id: "sante",
        title: "Établissements de santé et d'enseignement",
        blocks: [
          "Certains secteurs ont des règles propres. La CNDP a publié un guide de la vidéosurveillance dans les établissements relevant de l'éducation nationale et, en novembre 2025, un modèle de demande d'autorisation pour les systèmes de vidéosurveillance des établissements de santé. Pour ces établissements, la formalité est donc différente de la simple déclaration.",
        ],
      },
      {
        id: "lyrtech",
        title: "Ce que fait l'installateur",
        blocks: [
          "La déclaration est faite par le responsable du traitement (l'entreprise, le syndic), pas par l'installateur. L'installateur conçoit un système compatible avec les règles : emplacements et cadrages conformes, durée de conservation paramétrée, comptes et droits d'accès, sécurité du réseau. Il fournit aussi les éléments techniques utiles au dossier, comme le nombre et l'emplacement des caméras. Pour le budget d'un tel système, voir notre [guide des prix de la vidéosurveillance](/courant-faible/prix-camera-surveillance).",
        ],
      },
    ],
    faq: [
      {
        q: "Faut-il déclarer ses caméras à la CNDP quand on est un particulier ?",
        a: "Non, si les caméras filment uniquement votre propre habitation, sans filmer la voie publique ni les propriétés voisines.",
      },
      {
        q: "Combien de temps peut-on garder les images ?",
        a: "Trois mois au maximum pour les lieux de travail et les copropriétés, selon les fiches de la CNDP.",
      },
      {
        q: "Quel formulaire utiliser ?",
        a: "Le formulaire F-114, disponible sur le site de la CNDP, pour la déclaration préalable des systèmes de vidéosurveillance des lieux de travail et des copropriétés.",
      },
      {
        q: "Peut-on filmer les salariés à leur poste ?",
        a: "Non. Selon la CNDP, les caméras servent à la sécurité des biens et des personnes et ne doivent pas être utilisées pour surveiller les salariés.",
      },
      {
        q: "Qui fait la déclaration : l'installateur ou le client ?",
        a: "Le client, en tant que responsable du traitement : l'entreprise, ou le syndic pour une copropriété. L'installateur fournit les éléments techniques du système.",
      },
    ],
    related: ["/courant-faible/installation-camera-surveillance", "/courant-faible/prix-camera-surveillance", "/courant-faible/controle-d-acces"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
];
