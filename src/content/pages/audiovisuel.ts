import type { ContentPage } from "../types.ts";

/** Cocon audiovisuel : professionnels et particuliers */
export const audiovisuelPages: ContentPage[] = [
  {
    path: "/audiovisuel/sonorisation",
    cocon: "audiovisuel",
    kind: "prestation",
    name: "Sonorisation",
    summary: "Musique d'ambiance et annonces par zones pour bureaux, commerces, restaurants, hôtels et extérieurs.",
    keyword: "sonorisation au maroc",
    audience: "Professionnels et particuliers",
    serviceType: "Installation de sonorisation",
    seo: {
      title: "Sonorisation au Maroc : étude et installation",
      description:
        "Sonorisation d'ambiance et d'annonces pour commerces, restaurants, hôtels, bureaux et villas au Maroc : zonage, enceintes, amplification, réglage sur place.",
    },
    h1: "Sonorisation des espaces professionnels et résidentiels",
    lead:
      "Une bonne sonorisation se remarque par son absence de défauts : le même niveau sonore partout, des annonces intelligibles, aucune enceinte qui sature près d'une table. Lyrtech étudie l'espace, découpe les zones, choisit et place les enceintes, puis règle le système sur place pour une diffusion homogène.",
    essentials: [
      "Zonage : chaque espace a sa source et son volume, réglables séparément",
      "Enceintes choisies et espacées selon la hauteur sous plafond et l'usage",
      "Annonces au micro ou messages programmés, prioritaires sur la musique",
      "Réglage final dans la salle, avec le mobilier en place",
    ],
    sections: [
      {
        id: "usages",
        title: "Pour quels lieux ?",
        blocks: [
          {
            defs: [
              { term: "Restaurants et cafés", text: "Une ambiance différente en salle, en terrasse et au bar, un niveau qui laisse les conversations possibles." },
              { term: "Hôtels", text: "Hall, couloirs, restaurant, piscine et salles de séminaire, avec des annonces dans toutes les zones ou dans une seule." },
              { term: "Commerces", text: "Musique homogène dans tout le magasin, annonces aux clients, messages programmés." },
              { term: "Bureaux et sièges", text: "Annonces générales, diffusion dans les espaces communs, sonorisation des salles de réunion et des auditoriums." },
              { term: "Villas", text: "Musique dans les pièces de vie, sur la terrasse et au bord de la piscine, pilotée depuis un téléphone." },
            ],
          },
        ],
      },
      {
        id: "conception",
        title: "Comment se conçoit une sonorisation",
        blocks: [
          { h3: "Le zonage" },
          "L'espace est découpé en zones qui ont chacune leur source et leur volume. Une annonce peut être diffusée partout ou dans une seule zone, et la musique baisse automatiquement pendant l'annonce.",
          { h3: "Le choix et l'espacement des enceintes" },
          "Plus il y a d'enceintes à faible niveau, plus le son est homogène. Leur type (plafonnier, murale, projecteur de son, enceinte extérieure) et leur espacement dépendent de la hauteur sous plafond, de la surface et du niveau sonore visé.",
          { h3: "L'acoustique du lieu" },
          "Une salle carrelée et vitrée résonne : la parole y devient vite confuse. L'étude tient compte de la réverbération et du bruit de fond ; dans les cas difficiles, un traitement acoustique est plus efficace que des enceintes supplémentaires.",
          { h3: "Ligne 100 V ou basse impédance" },
          {
            table: {
              caption: "Deux façons de distribuer le son",
              head: ["Critère", "Ligne 100 V", "Basse impédance"],
              rows: [
                ["Principe", "De nombreuses enceintes en parallèle sur une même ligne, chacune avec son transformateur", "Quelques enceintes raccordées directement à l'amplificateur"],
                ["Usage", "Grandes surfaces, longues distances, nombreuses zones", "Petites zones, restitution musicale soignée"],
                ["Avantage", "Câblage simple, enceintes ajoutées facilement", "Qualité sonore et dynamique"],
              ],
            },
          },
        ],
      },
      {
        id: "equipements",
        title: "Les équipements",
        blocks: [
          {
            list: [
              "enceintes encastrées, murales ou suspendues, et enceintes extérieures résistantes aux intempéries ;",
              "amplificateurs ou amplificateurs multizones, dimensionnés sur la puissance totale des enceintes ;",
              "processeur audio pour l'égalisation, les délais, la limitation et les priorités ;",
              "sources : lecteur réseau, streaming, radio, entrée auxiliaire ;",
              "pupitre micro d'appel et messages préenregistrés ;",
              "commandes murales ou application pour le personnel.",
            ],
          },
          "Les équipements sont regroupés dans un meuble ou une baie ventilée, alimentés depuis un départ dédié du tableau électrique.",
        ],
      },
      {
        id: "reglage",
        title: "Le réglage sur place",
        blocks: [
          "Un système bien câblé mais mal réglé sonne mal. Après l'installation, nous réglons chaque zone dans les conditions réelles : niveaux, égalisation pour compenser l'acoustique, délais lorsque des enceintes sont éloignées les unes des autres, limitation pour protéger les haut-parleurs. Les réglages sont sauvegardés et verrouillés, et le personnel ne garde accès qu'aux commandes utiles.",
        ],
      },
      {
        id: "salles",
        title: "Salles de réunion et home cinéma",
        blocks: [
          "La sonorisation d'une salle de réunion ou de visioconférence obéit à d'autres contraintes : micros, annulation d'écho, intelligibilité à distance. Elle est traitée sur notre page [salle de réunion et visioconférence](/audiovisuel/salle-de-reunion). Pour une villa, la musique multiroom se conçoit souvent avec le [home cinéma](/audiovisuel/home-cinema).",
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on diffuser une musique différente dans chaque zone ?",
        a: "Oui. Un système multizone permet de choisir la source et le volume de chaque espace, et de diffuser une annonce dans une zone ou dans toutes.",
      },
      {
        q: "Les enceintes peuvent-elles être invisibles ?",
        a: "Elles peuvent être encastrées dans les plafonds ou les murs, avec des grilles peintes de la couleur du support. En extérieur, des modèles discrets se fondent dans les jardins.",
      },
      {
        q: "Le personnel peut-il régler le volume sans dérégler le système ?",
        a: "Oui. Les réglages techniques sont verrouillés ; le personnel dispose de commandes simples par zone : source et volume.",
      },
      {
        q: "Intervenez-vous dans un établissement déjà ouvert ?",
        a: "Oui. Les travaux sont planifiés en dehors des heures d'ouverture ou par zones, pour ne pas gêner l'activité.",
      },
    ],
    related: ["/audiovisuel/salle-de-reunion", "/audiovisuel/home-cinema"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/audiovisuel/salle-de-reunion",
    cocon: "audiovisuel",
    kind: "prestation",
    name: "Salle de réunion et visioconférence",
    summary: "Écran, caméra, micros et partage d'écran réunis dans une salle qui démarre en un geste.",
    keyword: "sonorisation salle de réunion",
    audience: "Entreprises, administrations et établissements",
    serviceType: "Équipement audiovisuel de salles de réunion et de visioconférence",
    seo: {
      title: "Salle de réunion et visioconférence : équipement",
      description:
        "Équipement de salles de réunion et de visioconférence : sonorisation, micros, caméra, écran, partage sans fil, compatibles Teams, Zoom et Meet.",
    },
    h1: "Équipement de salles de réunion et de visioconférence",
    lead:
      "Dans une réunion hybride, les participants à distance jugent la salle à son son : s'ils n'entendent pas, la réunion échoue. Lyrtech équipe les salles de réunion avec des micros et une sonorisation adaptés à la pièce, une caméra qui cadre les participants, un écran lisible et un partage d'écran qui fonctionne du premier coup.",
    essentials: [
      "Le son d'abord : micros adaptés à la salle et traitement de l'écho",
      "Caméra à cadrage automatique pour que chacun soit vu à distance",
      "Partage d'écran par câble unique ou sans fil, en un geste",
      "Compatibilité avec Teams, Zoom, Meet ou tout ordinateur apporté",
    ],
    sections: [
      {
        id: "types",
        title: "Quelle salle, quel équipement ?",
        blocks: [
          {
            table: {
              caption: "Équipement type selon la taille de la salle",
              head: ["Salle", "Usage", "Équipement type"],
              rows: [
                ["Petite salle de quelques personnes", "Points rapides, appels en visioconférence", "Barre de visioconférence tout-en-un (caméra, micros, haut-parleurs) et un écran"],
                ["Salle de réunion moyenne", "Réunions d'équipe, présentations, réunions hybrides", "Caméra à cadrage automatique, micros de plafond ou de table, haut-parleurs, grand écran ou double écran"],
                ["Grande salle, salle du conseil", "Conseils, comités, formations", "Micros par participant ou micros de plafond, processeur audio, plusieurs caméras, sonorisation de la salle"],
                ["Auditorium, salle de formation", "Conférences, événements internes", "Sonorisation de salle, micros sans fil, projection ou mur d'images, captation"],
              ],
            },
          },
        ],
      },
      {
        id: "son",
        title: "Le son : micros, haut-parleurs et écho",
        blocks: [
          "Le micro est le maillon le plus important d'une salle de visioconférence. Trop loin, il capte la réverbération ; mal placé, il capte la ventilation. Selon la salle, on choisit des micros intégrés à une barre de visioconférence, des micros de table, ou des micros de plafond à formation de faisceau qui suivent la voix sans encombrer la table.",
          "Un processeur audio assure l'annulation d'écho : sans lui, les participants à distance s'entendent eux-mêmes avec un retard. Il égalise aussi les voix et limite les bruits de fond. Dans une salle très réverbérante, quelques panneaux acoustiques améliorent plus l'intelligibilité que n'importe quel micro. Les principes de diffusion sont les mêmes que pour notre [sonorisation](/audiovisuel/sonorisation) d'espaces.",
        ],
      },
      {
        id: "image",
        title: "L'image : caméra et écran",
        blocks: [
          {
            defs: [
              { term: "Caméra", text: "Placée à hauteur des yeux, au-dessus ou au-dessous de l'écran, avec un cadrage automatique sur les personnes présentes ou sur celle qui parle." },
              { term: "Écran", text: "Taille choisie pour que le texte le plus petit reste lisible depuis la place la plus éloignée. Un double écran sépare les participants distants et le contenu partagé." },
              { term: "Éclairage", text: "Un éclairage du visage sans contre-jour : une fenêtre derrière les participants les transforme en silhouettes à l'écran." },
            ],
          },
        ],
      },
      {
        id: "plateformes",
        title: "Salle dédiée ou ordinateur apporté ?",
        blocks: [
          {
            table: {
              caption: "Deux façons d'utiliser la salle",
              head: ["Mode", "Principe", "Pour qui"],
              rows: [
                ["Salle dédiée à une plateforme", "Un ordinateur de salle et une tablette de commande lancent la réunion Teams ou Zoom prévue au calendrier", "Entreprises qui utilisent une plateforme principale"],
                ["Ordinateur apporté", "L'utilisateur branche son ordinateur par un câble unique ou se connecte sans fil ; la caméra, les micros et l'écran de la salle deviennent ceux de son ordinateur", "Organisations qui reçoivent des clients sur plusieurs plateformes"],
              ],
            },
          },
          "Les deux modes peuvent coexister dans la même salle.",
        ],
      },
      {
        id: "integration",
        title: "Intégration et câblage",
        blocks: [
          "Une salle propre n'a pas de câbles qui traînent. Les liaisons passent dans le faux plafond, le faux plancher ou des fourreaux vers un boîtier de table. Les équipements sont reliés au réseau de l'entreprise sur un réseau dédié, et la salle dispose de prises électriques et réseau prévues dès l'aménagement, en lien avec le [câblage informatique](/courant-faible/cablage-informatique) du bâtiment.",
          {
            list: [
              "boîtier de table avec câble unique pour l'image, le son, la caméra et la charge ;",
              "partage d'écran sans fil pour les invités ;",
              "tablette ou bouton de démarrage ;",
              "panneau de réservation à l'entrée de la salle, relié au calendrier ;",
              "prise en main avec les utilisateurs et notice laissée dans la salle.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: "La salle fonctionnera-t-elle avec Teams, Zoom et Meet ?",
        a: "Oui. Une salle dédiée à une plateforme principale peut aussi accueillir l'ordinateur d'un participant pour les réunions sur une autre plateforme.",
      },
      {
        q: "Faut-il des micros sur la table ?",
        a: "Pas forcément. Dans les petites salles, la barre de visioconférence suffit ; dans les salles moyennes et grandes, des micros de plafond libèrent la table tout en captant chaque voix.",
      },
      {
        q: "Pouvez-vous équiper une salle existante ?",
        a: "Oui. La visite permet de repérer les passages de câbles, l'emplacement de l'écran et de la caméra, et les défauts acoustiques à corriger.",
      },
      {
        q: "Combien de temps faut-il pour lancer une réunion ?",
        a: "L'objectif est un démarrage en un geste : un appui sur la tablette ou le branchement d'un câble. C'est ce que nous vérifions lors de la prise en main avec vos équipes.",
      },
    ],
    related: ["/audiovisuel/sonorisation", "/audiovisuel/home-cinema"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/audiovisuel/home-cinema",
    cocon: "audiovisuel",
    kind: "prestation",
    name: "Home cinéma et multiroom",
    summary: "Salle dédiée ou salon : projection ou grand écran, son multicanal, enceintes encastrées, musique dans chaque pièce.",
    keyword: "home cinéma maroc",
    audience: "Particuliers",
    serviceType: "Installation de home cinéma et de multiroom",
    seo: {
      title: "Home cinéma au Maroc : salle dédiée et salon",
      description:
        "Installation de home cinéma sur mesure au Maroc : salle dédiée ou salon, projection 4K ou grand écran, son multicanal et Dolby Atmos, multiroom.",
    },
    h1: "Home cinéma et multiroom sur mesure",
    lead:
      "Un home cinéma réussi tient autant à la pièce qu'au matériel : dimensions, placement des enceintes, acoustique et obscurité comptent autant que le projecteur. Lyrtech conçoit et installe des home cinémas en salle dédiée ou dans le salon, en son multicanal jusqu'aux formats immersifs, et la musique multiroom dans le reste de la maison.",
    essentials: [
      "Salle dédiée ou salon : deux approches, deux niveaux d'intégration",
      "Son multicanal 5.1, 7.1 ou immersif (enceintes de plafond pour le Dolby Atmos)",
      "Projection sur toile ou grand écran, selon la pièce et la lumière",
      "Câblage prévu avant les finitions, réglage à la mesure, une seule télécommande",
    ],
    sections: [
      {
        id: "approches",
        title: "Salle dédiée ou salon ?",
        blocks: [
          {
            table: {
              caption: "Deux approches du home cinéma",
              head: ["Critère", "Salle dédiée", "Salon"],
              rows: [
                ["Image", "Vidéoprojecteur et grande toile, obscurité totale", "Grand téléviseur, ou projecteur avec toile motorisée escamotable"],
                ["Son", "Configuration multicanale complète, enceintes encastrées", "Enceintes discrètes ou encastrées, barre de son haut de gamme dans les cas simples"],
                ["Acoustique", "Traitement complet et isolation du reste de la maison", "Correction limitée, compatible avec la décoration"],
                ["Usage", "Cinéma, sport, jeux, en immersion", "Usage quotidien et séances de cinéma"],
              ],
            },
          },
        ],
      },
      {
        id: "son",
        title: "Le son multicanal",
        blocks: [
          "La notation des configurations indique le nombre d'enceintes : 5.1 signifie cinq enceintes autour de l'auditeur et un caisson de basses ; 7.1 en ajoute deux à l'arrière. Les formats immersifs comme le Dolby Atmos ajoutent des enceintes en hauteur : une configuration 7.1.4 compte quatre enceintes de plafond.",
          "Les enceintes sont placées selon des angles précis par rapport à la place principale. Un ampli-tuner ou un processeur audio-vidéo décode les formats et pilote l'ensemble ; il est réglé à la fin de l'installation par une mesure au micro dans la pièce.",
        ],
      },
      {
        id: "image",
        title: "L'image : projection ou écran",
        blocks: [
          "La taille de l'image se choisit selon la distance de visionnage. Le vidéoprojecteur offre les plus grandes images mais exige une pièce sombre ; un grand téléviseur reste lisible en pleine lumière. La toile, fixe ou motorisée, est choisie pour la luminosité de la pièce et la position du projecteur.",
          "Les liaisons vidéo sont prévues pour les débits des sources actuelles (4K, haute plage dynamique) : sur les longues distances entre l'équipement et le projecteur, des câbles HDMI optiques assurent un signal stable.",
        ],
      },
      {
        id: "acoustique",
        title: "Acoustique et isolation",
        blocks: [
          "Il faut distinguer deux sujets. L'isolation empêche le son de sortir de la salle et de gêner le reste de la maison ; elle se décide au moment des cloisons et des portes. La correction acoustique maîtrise les réflexions à l'intérieur de la salle, avec des panneaux absorbants et diffusants, pour des dialogues clairs et des basses tenues.",
        ],
      },
      {
        id: "multiroom",
        title: "Multiroom : la musique dans toute la maison",
        blocks: [
          "Le multiroom diffuse la musique dans chaque pièce, sur la terrasse et au bord de la piscine, avec une source et un volume par zone, pilotés depuis un téléphone. Les enceintes sont encastrées dans les plafonds et les principes de zonage sont ceux de la [sonorisation](/audiovisuel/sonorisation). Le multiroom et le home cinéma peuvent aussi être commandés par la [domotique de la villa](/domotique/villa) : un scénario « cinéma » baisse la lumière, ferme les volets et allume le projecteur.",
        ],
      },
      {
        id: "chantier",
        title: "Prévoir le home cinéma pendant les travaux",
        blocks: [
          {
            ol: [
              "Étude de la pièce : dimensions, places assises, position de l'écran et des enceintes.",
              "Plan de câblage : enceintes, caisson, projecteur, sources, réseau, alimentation.",
              "Passage des câbles et des fourreaux avant les plafonds et les enduits.",
              "Pose des enceintes, de l'écran et des équipements après les finitions.",
              "Réglage, mesure acoustique et programmation de la télécommande.",
              "Prise en main avec toute la famille.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: "Quelle taille de pièce faut-il pour un home cinéma ?",
        a: "Il n'y a pas de minimum strict : l'équipement s'adapte à la pièce. La configuration des enceintes et la taille de l'image se choisissent selon les dimensions et la distance de la place principale.",
      },
      {
        q: "Peut-on installer un home cinéma dans un salon déjà fini ?",
        a: "Oui. Des enceintes discrètes, une toile motorisée escamotable et des passages de câbles soignés permettent d'éviter les gros travaux.",
      },
      {
        q: "Une seule télécommande pour tout piloter, c'est possible ?",
        a: "Oui. Une télécommande universelle ou une application lance une séance : sources, projecteur, son et, avec la domotique, la lumière et les volets.",
      },
      {
        q: "Faut-il isoler la salle ?",
        a: "Pour une salle dédiée utilisée à fort volume, oui, si vous ne voulez pas gêner le reste de la maison. L'isolation se décide pendant les travaux de cloisons.",
      },
    ],
    related: ["/audiovisuel/sonorisation", "/audiovisuel/salle-de-reunion", "/domotique/villa"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
];
