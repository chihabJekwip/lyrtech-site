import type { ContentPage } from "../types.ts";

/** Cocon domotique : particuliers (villa) et professionnels (GTB) */
export const domotiquePages: ContentPage[] = [
  {
    path: "/domotique/villa",
    cocon: "domotique",
    kind: "prestation",
    name: "Domotique de villa",
    summary: "Éclairage, volets, climatisation, portail, arrosage et scénarios pilotés depuis un interrupteur, un écran ou un téléphone.",
    keyword: "domotique dans une maison",
    audience: "Particuliers",
    serviceType: "Installation de domotique résidentielle",
    seo: {
      title: "Domotique de villa et maison connectée",
      description:
        "Domotique dans une maison ou une villa au Maroc : éclairage, volets, climatisation, portail, arrosage, scénarios et commande à distance. Neuf et rénovation.",
    },
    h1: "La domotique dans une villa : une maison qui suit vos habitudes",
    lead:
      "La domotique relie les équipements de la maison pour les commander ensemble : un appui sur « je pars » éteint les lumières, ferme les volets, coupe la climatisation et active l'alarme. Lyrtech conçoit, câble et programme la domotique des villas, en construction comme en rénovation, avec une installation qui fonctionne localement et reste simple au quotidien.",
    essentials: [
      "Éclairage, volets, climatisation, portail, arrosage et piscine sur un même système",
      "Scénarios de vie : départ, retour, nuit, vacances, cinéma",
      "Interrupteurs classiques conservés, complétés par un écran et une application",
      "Fonctionnement local : la maison reste pilotable sans internet",
    ],
    sections: [
      {
        id: "fonctions",
        title: "Ce que la domotique peut piloter",
        blocks: [
          {
            defs: [
              { term: "Éclairage", text: "Allumage, variation, ambiances par pièce, extinction générale, éclairage extérieur à la tombée de la nuit." },
              { term: "Volets et stores", text: "Ouverture et fermeture par pièce, par façade ou selon l'ensoleillement, fermeture générale en un geste." },
              { term: "Climatisation et chauffage", text: "Consignes par pièce, programmation horaire, arrêt automatique fenêtre ouverte ou maison inoccupée." },
              { term: "Extérieurs", text: "Portail et porte de garage, arrosage du jardin, filtration et éclairage de la piscine." },
              { term: "Sécurité", text: "Intégration de l'alarme, des caméras et du visiophone, simulation de présence pendant les absences." },
              { term: "Son et image", text: "Musique multiroom et scénario cinéma en lien avec le [home cinéma](/audiovisuel/home-cinema)." },
              { term: "Énergie", text: "Suivi des consommations, délestage, déclenchement de certains usages quand les panneaux solaires produisent." },
            ],
          },
        ],
      },
      {
        id: "scenarios",
        title: "Les scénarios, ce qui change vraiment le quotidien",
        blocks: [
          "Piloter une lampe depuis son téléphone n'a que peu d'intérêt. La valeur de la domotique est dans les scénarios, qui enchaînent plusieurs actions :",
          {
            list: [
              "« Je pars » : tout s'éteint, les volets se ferment, la climatisation passe en veille, l'alarme s'active ;",
              "« Je rentre » : éclairage d'accueil, volets ouverts selon l'heure, climatisation relancée ;",
              "« Nuit » : extinction générale, volets fermés, alarme en mode partiel, veilleuses de circulation ;",
              "« Vacances » : simulation de présence, arrosage maintenu, alertes sur téléphone ;",
              "« Cinéma » : lumière baissée, volets fermés, projecteur et son allumés.",
            ],
          },
        ],
      },
      {
        id: "commandes",
        title: "Comment on commande la maison",
        blocks: [
          "La domotique ne doit pas obliger à sortir son téléphone pour allumer une lampe. Les interrupteurs restent à leur place, avec des boutons supplémentaires pour les scénarios. Un écran tactile au mur centralise les commandes, l'application permet d'agir à distance, et la commande vocale peut compléter l'ensemble.",
        ],
      },
      {
        id: "technologie",
        title: "Filaire ou radio : construction et rénovation",
        blocks: [
          {
            table: {
              caption: "Choisir la technologie selon le chantier",
              head: ["Situation", "Technologie conseillée", "Pourquoi"],
              rows: [
                ["Construction neuve", "Filaire, sur un bus comme KNX", "Fiabilité, durée de vie, interopérabilité, pas de piles"],
                ["Rénovation lourde", "Filaire, en profitant des saignées et des nouveaux circuits", "Même qualité qu'en neuf"],
                ["Rénovation légère", "Modules radio derrière l'appareillage existant", "Pas de nouveaux câbles, installation rapide"],
                ["Extension d'une installation filaire", "Filaire, complété par la radio aux endroits inaccessibles", "Un seul système, une seule application"],
              ],
            },
          },
          "Le standard filaire le plus répandu est présenté sur notre page [domotique KNX](/domotique/knx).",
        ],
      },
      {
        id: "chantier",
        title: "Prévoir la domotique pendant les travaux",
        blocks: [
          {
            ol: [
              "Liste des fonctions et des scénarios souhaités, pièce par pièce.",
              "Plan des commandes, des capteurs et des équipements pilotés.",
              "Tableau électrique dimensionné pour les modules domotiques.",
              "Câble bus et câbles de puissance posés avec l'électricité, avant les enduits.",
              "Pose de l'appareillage et des modules après les finitions.",
              "Programmation, essais pièce par pièce, prise en main de l'application.",
            ],
          },
          "La domotique est câblée par la même équipe que l'électricité de la maison : les circuits sont pensés pour être pilotés dès le départ.",
        ],
      },
      {
        id: "solaire",
        title: "Domotique et production solaire",
        blocks: [
          "Une villa équipée de [panneaux photovoltaïques](/solaire/panneaux-photovoltaiques) gagne à consommer pendant les heures de production. La domotique peut lancer la filtration de la piscine, le chauffe-eau ou la recharge d'un véhicule lorsque les panneaux produisent, et augmenter ainsi la part d'électricité autoconsommée.",
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on installer la domotique dans une maison déjà construite ?",
        a: "Oui. En rénovation légère, des modules radio s'installent derrière les interrupteurs et les prises existants, sans nouveaux câbles.",
      },
      {
        q: "Que se passe-t-il si internet est coupé ?",
        a: "Les interrupteurs, les scénarios et les programmations continuent de fonctionner localement. Seul l'accès à distance est suspendu.",
      },
      {
        q: "Peut-on garder des interrupteurs classiques ?",
        a: "Oui, et c'est conseillé : chacun doit pouvoir allumer la lumière sans application. Les interrupteurs domotiques ont l'aspect et l'usage d'interrupteurs ordinaires.",
      },
      {
        q: "Peut-on faire évoluer l'installation plus tard ?",
        a: "Oui. Une installation sur un standard ouvert s'enrichit de nouvelles fonctions sans tout reprendre, à condition de disposer du fichier de programmation.",
      },
      {
        q: "Combien coûte la domotique d'une villa ?",
        a: "Le budget dépend surtout du nombre de fonctions et de la technologie. Notre [guide des prix de la domotique](/domotique/prix-domotique) détaille ce qui le fait varier.",
      },
    ],
    related: ["/domotique/knx", "/domotique/prix-domotique", "/domotique/gtb-batiments-tertiaires"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/domotique/gtb-batiments-tertiaires",
    cocon: "domotique",
    kind: "prestation",
    name: "GTB des bâtiments tertiaires",
    summary: "Supervision de la climatisation, de l'éclairage, des comptages et des alarmes techniques des bâtiments professionnels.",
    keyword: "gtb",
    audience: "Entreprises, promoteurs tertiaires, hôtels et établissements",
    serviceType: "Gestion technique du bâtiment (GTB)",
    seo: {
      title: "GTB : gestion technique des bâtiments tertiaires",
      description:
        "GTB des bâtiments tertiaires : supervision de la climatisation, de l'éclairage, des comptages d'énergie et des alarmes techniques. Bureaux, hôtels, cliniques.",
    },
    h1: "GTB : la gestion technique des bâtiments tertiaires",
    lead:
      "Une GTB (gestion technique du bâtiment) relie les équipements techniques d'un bâtiment à une supervision unique : climatisation, ventilation, éclairage, comptages et alarmes. L'exploitant voit l'état du bâtiment en temps réel, programme les horaires et repère les dérives de consommation avant qu'elles ne coûtent cher.",
    essentials: [
      "Une supervision unique pour la climatisation, l'éclairage, l'énergie et les alarmes techniques",
      "Programmation horaire et réduite hors occupation",
      "Comptage par usage pour mesurer et réduire les consommations",
      "Protocoles ouverts (BACnet, Modbus, KNX, DALI) pour ne dépendre d'aucun fabricant",
    ],
    sections: [
      {
        id: "definition",
        title: "GTB, GTC, domotique : de quoi parle-t-on ?",
        blocks: [
          {
            defs: [
              { term: "GTC (gestion technique centralisée)", text: "Supervision d'un lot technique, par exemple la climatisation, avec ses alarmes et ses commandes." },
              { term: "GTB (gestion technique du bâtiment)", text: "Supervision de l'ensemble des lots techniques du bâtiment, avec des fonctions transverses : horaires, scénarios, énergie, alarmes." },
              { term: "Domotique", text: "Le même principe appliqué au logement, centré sur le confort et l'usage. Voir notre page [domotique de villa](/domotique/villa)." },
            ],
          },
        ],
      },
      {
        id: "fonctions",
        title: "Ce que supervise une GTB",
        blocks: [
          {
            list: [
              "climatisation et ventilation : consignes, plages horaires, états de marche, défauts ;",
              "éclairage : commande par zone, détection de présence, gradation selon la lumière du jour, extinction programmée ;",
              "énergie : compteurs par départ et par usage, courbes de consommation, alertes de dépassement ;",
              "alarmes techniques : défauts de pompes, de groupes froids, d'onduleurs, niveaux de cuves, fuites ;",
              "occultations : stores et brise-soleil selon l'ensoleillement des façades ;",
              "remontées d'état des autres systèmes : contrôle d'accès, sécurité incendie, ascenseurs.",
            ],
          },
          "Le comptage par usage s'appuie sur des compteurs installés dans les tableaux électriques, en particulier au [TGBT](/courant-fort/tgbt-distribution), qui est le point de départ de toute mesure des consommations électriques du bâtiment.",
        ],
      },
      {
        id: "architecture",
        title: "L'architecture d'une GTB",
        blocks: [
          {
            table: {
              caption: "Les trois niveaux d'une GTB",
              head: ["Niveau", "Rôle", "Équipements"],
              rows: [
                ["Terrain", "Mesurer et agir", "Capteurs, compteurs, actionneurs, régulateurs d'équipements"],
                ["Automatisme", "Réguler et exécuter les programmes", "Automates, contrôleurs, passerelles entre protocoles"],
                ["Supervision", "Visualiser, alerter, analyser", "Logiciel de supervision, postes de consultation, accès à distance"],
              ],
            },
          },
          "Les équipements dialoguent par des protocoles standardisés : BACnet pour la supervision et la climatisation, Modbus pour de nombreux équipements et compteurs, [KNX](/domotique/knx) pour l'éclairage et les occultations, DALI pour la gradation de l'éclairage, M-Bus pour certains compteurs. Choisir des protocoles ouverts évite d'être lié à un seul fournisseur pour la maintenance.",
        ],
      },
      {
        id: "energie",
        title: "Réduire les consommations",
        blocks: [
          "Dans un bâtiment tertiaire, une part des consommations vient d'équipements qui fonctionnent sans utilité : climatisation de bureaux vides, éclairage la nuit, consignes déréglées. La GTB les met en évidence et les corrige par des programmations horaires, des réduits hors occupation et des alertes.",
          "La norme ISO 52120-1 classe les systèmes d'automatisation et de gestion technique du bâtiment selon leur contribution à la performance énergétique, de la classe D (non performant) à la classe A (haute performance). Elle sert de référence pour définir le niveau de GTB attendu dans un cahier des charges.",
        ],
      },
      {
        id: "pour-qui",
        title: "Pour quels bâtiments ?",
        blocks: [
          {
            defs: [
              { term: "Bureaux et sièges", text: "Climatisation et éclairage par plateau, horaires d'occupation, comptage par locataire ou par étage." },
              { term: "Hôtels", text: "Gestion des chambres selon l'occupation, supervision des installations techniques, alertes aux équipes de maintenance." },
              { term: "Établissements de santé", text: "Surveillance des équipements critiques, alarmes techniques, continuité d'alimentation." },
              { term: "Commerces et centres commerciaux", text: "Horaires d'ouverture, éclairage des vitrines et des parkings, consommations par zone." },
              { term: "Établissements d'enseignement", text: "Programmation selon les emplois du temps et les périodes de vacances." },
            ],
          },
        ],
      },
      {
        id: "projet",
        title: "Déroulement d'un projet de GTB",
        blocks: [
          {
            ol: [
              "Recensement des équipements à superviser et de leurs protocoles de communication.",
              "Analyse fonctionnelle : ce que la GTB doit afficher, commander, alerter et enregistrer.",
              "Architecture, liste des points et choix des automates et de la supervision.",
              "Câblage du bus et des équipements, raccordement des compteurs.",
              "Programmation, vues de supervision, essais point par point.",
              "Formation des exploitants et remise du dossier : liste des points, programmes, sauvegardes.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: "Quelle différence entre GTB et GTC ?",
        a: "La GTC supervise un lot technique, la GTB l'ensemble des lots d'un bâtiment, avec des fonctions transverses comme les horaires et la gestion de l'énergie.",
      },
      {
        q: "Peut-on installer une GTB dans un bâtiment existant ?",
        a: "Oui. On commence par recenser les équipements et leurs capacités de communication ; ceux qui n'en ont pas peuvent être raccordés par des modules d'entrées et de sorties.",
      },
      {
        q: "La GTB fait-elle baisser la facture d'énergie ?",
        a: "Elle permet de repérer et de corriger les consommations inutiles : équipements qui tournent hors occupation, consignes déréglées, éclairage oublié. Le gain dépend du bâtiment et de l'usage qui est fait de la supervision.",
      },
      {
        q: "Peut-on consulter la GTB à distance ?",
        a: "Oui, par un accès sécurisé à la supervision, avec des comptes et des droits par utilisateur, et des alertes envoyées aux équipes de maintenance.",
      },
    ],
    related: ["/domotique/knx", "/domotique/villa"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/domotique/knx",
    cocon: "domotique",
    kind: "prestation",
    name: "Domotique KNX",
    summary: "Le standard ouvert de la domotique filaire : fonctionnement, avantages, limites et bonnes pratiques.",
    keyword: "domotique knx",
    audience: "Professionnels et particuliers",
    serviceType: "Installation domotique KNX",
    seo: {
      title: "Domotique KNX : fonctionnement et installation",
      description:
        "Domotique KNX pour villas et bâtiments tertiaires au Maroc : principe du bus, topologie, programmation ETS, interopérabilité, avantages et limites.",
    },
    h1: "Domotique KNX : le standard ouvert du bâtiment",
    lead:
      "KNX est un standard international de domotique et de gestion du bâtiment (ISO/CEI 14543-3) : les interrupteurs, capteurs et actionneurs de centaines de fabricants communiquent sur un même bus. Lyrtech conçoit et installe des projets KNX pour les villas et les bâtiments tertiaires, et remet le fichier de programmation au propriétaire.",
    essentials: [
      "Standard ouvert : des produits de nombreux fabricants sur un même bus",
      "Système décentralisé : pas de boîtier central dont tout dépend",
      "Bus filaire en très basse tension, posé avec l'électricité",
      "Programmation avec le logiciel ETS ; le fichier du projet doit vous être remis",
    ],
    sections: [
      {
        id: "principe",
        title: "Comment fonctionne KNX",
        blocks: [
          "Dans une installation classique, l'interrupteur coupe directement le circuit de la lampe. En KNX, l'interrupteur envoie un message sur le bus, et c'est un actionneur placé dans le tableau qui commande le circuit. Cette séparation entre commande et puissance permet de changer le rôle d'un bouton par programmation, sans toucher aux câbles.",
          {
            defs: [
              { term: "Le bus", text: "Une paire torsadée qui relie tous les participants et transporte à la fois les messages et l'alimentation en très basse tension." },
              { term: "Les capteurs", text: "Boutons-poussoirs, détecteurs de présence, sondes de température, stations météo : ils envoient des informations." },
              { term: "Les actionneurs", text: "Modules de commutation, de variation, de volets, de vannes, généralement installés dans le tableau : ils agissent." },
              { term: "Les adresses de groupe", text: "Elles relient logiquement un capteur aux actionneurs qu'il commande ; c'est le cœur de la programmation." },
            ],
          },
        ],
      },
      {
        id: "avantages",
        title: "Pourquoi choisir KNX",
        blocks: [
          {
            list: [
              "interopérabilité : les produits certifiés KNX de fabricants différents fonctionnent ensemble ;",
              "pérennité : un standard ouvert, international, adopté depuis des décennies dans le bâtiment ;",
              "fiabilité : chaque participant a sa propre intelligence, la panne d'un module n'arrête pas le reste ;",
              "indépendance : un autre intégrateur peut reprendre l'installation avec le fichier de projet ;",
              "étendue : de la villa au bâtiment tertiaire, avec les mêmes principes.",
            ],
          },
        ],
      },
      {
        id: "limites",
        title: "Les limites à connaître",
        blocks: [
          "KNX n'est pas la solution à tout. Le bus filaire suppose des travaux d'électricité : il se prévoit en construction ou en rénovation lourde. Les modules coûtent plus cher que des solutions radio grand public, et la programmation demande un logiciel professionnel et une compétence spécifique. Pour une rénovation légère, des modules radio sont souvent plus adaptés : voir notre page [domotique de villa](/domotique/villa).",
        ],
      },
      {
        id: "topologie",
        title: "Topologie et supports de communication",
        blocks: [
          {
            table: {
              caption: "Les supports de communication KNX",
              head: ["Support", "Principe", "Usage"],
              rows: [
                ["KNX TP (paire torsadée)", "Bus filaire en très basse tension", "Le support de référence en construction"],
                ["KNX IP", "Communication sur le réseau Ethernet", "Liaison entre lignes, accès à la supervision et au réseau"],
                ["KNX RF (radio)", "Communication sans fil", "Compléments là où aucun câble ne peut passer"],
              ],
            },
          },
          "L'installation est organisée en lignes et en zones, reliées par des coupleurs. Ce découpage limite le trafic sur chaque ligne et permet d'étendre l'installation à de grands bâtiments.",
        ],
      },
      {
        id: "programmation",
        title: "La programmation ETS et le fichier du projet",
        blocks: [
          "Une installation KNX se programme avec ETS, le logiciel de l'association KNX. Le fichier du projet contient toute la logique de l'installation : participants, adresses, paramètres. Sans lui, modifier l'installation devient très difficile.",
          { note: "Exigez la remise du fichier ETS de votre projet à la fin du chantier, avec la liste des adresses de groupe. C'est ce qui garantit votre indépendance vis-à-vis de l'intégrateur." },
        ],
      },
      {
        id: "integration",
        title: "KNX et les autres systèmes",
        blocks: [
          "KNX s'intègre à la [GTB des bâtiments tertiaires](/domotique/gtb-batiments-tertiaires) par des passerelles vers BACnet ou Modbus, à l'éclairage DALI, à la climatisation, à l'audio multiroom et aux interphones. Un serveur de visualisation donne accès à l'installation depuis un écran ou un téléphone.",
        ],
      },
    ],
    faq: [
      {
        q: "KNX fonctionne-t-il sans internet ?",
        a: "Oui. KNX est un système local et décentralisé : toutes les fonctions marchent sans internet. Internet ne sert qu'à l'accès à distance.",
      },
      {
        q: "Peut-on mélanger des marques en KNX ?",
        a: "Oui, c'est le principe du standard : les produits certifiés KNX de fabricants différents communiquent sur le même bus.",
      },
      {
        q: "Peut-on installer KNX en rénovation ?",
        a: "Oui en rénovation lourde, lorsque les circuits sont refaits. En rénovation légère, KNX RF ou d'autres solutions radio sont plus adaptés.",
      },
      {
        q: "Que se passe-t-il si mon installateur n'est plus disponible ?",
        a: "Avec le fichier ETS du projet, n'importe quel intégrateur KNX peut reprendre et faire évoluer l'installation. C'est pourquoi ce fichier doit vous être remis.",
      },
    ],
    related: ["/domotique/villa", "/domotique/gtb-batiments-tertiaires", "/domotique/prix-domotique"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/domotique/prix-domotique",
    cocon: "domotique",
    kind: "guide-prix",
    name: "Prix de la domotique",
    summary: "Ce qui fait varier le budget d'une installation domotique : fonctions, technologie, commandes, intégrations.",
    keyword: "domotique maroc prix",
    audience: "Particuliers",
    seo: {
      title: "Domotique au Maroc : prix et budget, le guide",
      description:
        "Prix de la domotique au Maroc : ce qui fait varier le budget d'une maison connectée, filaire ou radio, niveaux d'équipement et questions pour comparer les devis.",
    },
    h1: "Prix de la domotique : ce qui fait varier le budget d'une maison connectée",
    lead:
      "Le prix d'une installation domotique dépend avant tout du nombre de fonctions pilotées (circuits d'éclairage, volets, zones de climatisation), de la technologie choisie (radio ou filaire KNX) et du niveau d'intégration avec la sécurité, le son et l'énergie. Ce guide explique chaque facteur et la façon de comparer deux devis.",
    essentials: [
      "Le nombre de points pilotés est le premier facteur de prix",
      "Radio en rénovation légère, filaire en construction : deux budgets différents",
      "La programmation et la documentation font partie du prix, et de la qualité",
      "Comparer des devis à liste de fonctions identique",
    ],
    sections: [
      {
        id: "niveaux",
        title: "Trois niveaux d'équipement",
        blocks: [
          {
            table: {
              caption: "Niveaux d'équipement domotique",
              head: ["Niveau", "Contenu type", "Technologie courante"],
              rows: [
                ["Essentiel", "Éclairage et volets des pièces principales, quelques scénarios, application", "Modules radio derrière l'appareillage existant"],
                ["Maison pilotée", "Éclairage, volets, climatisation par pièce, scénarios de vie, écran mural", "Filaire (KNX) en construction, radio en rénovation"],
                ["Maison intégrée", "Tout le précédent, plus alarme, caméras, visiophone, multiroom, énergie et solaire", "Filaire avec serveur de visualisation et passerelles"],
              ],
            },
          },
        ],
      },
      {
        id: "facteurs",
        title: "Les facteurs qui font varier le prix",
        blocks: [
          { h3: "Le nombre de points" },
          "Chaque circuit d'éclairage, chaque volet, chaque zone de climatisation est un point piloté, avec son module ou sa sortie d'actionneur. Une villa de six pièces et une villa de quinze pièces n'ont pas le même nombre de points.",
          { h3: "La variation de l'éclairage" },
          "Allumer et éteindre coûte moins cher que faire varier l'intensité, qui demande des modules adaptés au type de lampes.",
          { h3: "La technologie" },
          "La radio limite les travaux en rénovation. Le filaire, comme [KNX](/domotique/knx), demande un câble bus et un tableau plus grand, mais offre durabilité et interopérabilité.",
          { h3: "Les commandes" },
          "Boutons-poussoirs, écrans tactiles muraux, application, commande vocale : le nombre et le type d'écrans pèsent dans le budget.",
          { h3: "Les intégrations" },
          "Relier l'alarme, les caméras, le visiophone, la musique multiroom ou l'installation solaire demande des passerelles et de la programmation supplémentaires.",
          { h3: "La programmation" },
          "Le temps passé à programmer les scénarios, à les essayer et à les ajuster avec vous est une partie du prix souvent sous-estimée, et une partie de la qualité.",
        ],
      },
      {
        id: "construction",
        title: "Construction ou rénovation ?",
        blocks: [
          "En construction neuve, la domotique filaire remplace une partie de l'électricité classique : le surcoût porte sur les modules et la programmation, pas sur des travaux supplémentaires. En rénovation, le coût dépend de l'accès aux circuits existants. C'est pourquoi le meilleur moment pour décider est celui des plans électriques. Les choix possibles sont détaillés sur notre page [domotique de villa](/domotique/villa).",
        ],
      },
      {
        id: "comparer",
        title: "Comparer deux devis de domotique",
        blocks: [
          "Avant de comparer les montants, vérifiez que les deux offres décrivent la même installation :",
          {
            list: [
              "la liste des fonctions et le nombre de points par pièce ;",
              "la technologie (radio, KNX, autre) et les références du matériel ;",
              "les commandes : nombre de boutons, d'écrans, application ;",
              "les intégrations comprises (alarme, caméras, visiophone, multiroom, énergie) ;",
              "la programmation des scénarios et les ajustements après la mise en service ;",
              "la remise du fichier de programmation et de la documentation ;",
              "la prise en main et les conditions d'évolution future.",
            ],
          },
        ],
      },
      {
        id: "devis",
        title: "Obtenir un devis précis",
        blocks: [
          "Le devis se construit à partir de la liste des fonctions souhaitées, pièce par pièce. Envoyez-nous les plans de la maison et ce que vous voulez piloter ; après une visite, vous recevez une proposition détaillée par fonction. Pour l'ensemble du métier, voir notre page [domotique et GTB](/metiers/domotique).",
        ],
      },
    ],
    faq: [
      {
        q: "La domotique filaire coûte-t-elle plus cher que la radio ?",
        a: "Les modules filaires et la programmation représentent un budget plus élevé, mais en construction neuve, une partie de l'électricité classique est remplacée. En rénovation légère, la radio évite des travaux.",
      },
      {
        q: "Peut-on commencer petit et compléter plus tard ?",
        a: "Oui, à condition de choisir un système évolutif dès le départ et de prévoir la place nécessaire dans le tableau.",
      },
      {
        q: "La programmation est-elle comprise dans le prix ?",
        a: "Elle doit l'être, avec les essais et la prise en main : c'est une part importante du travail. Vérifiez ce point dans toute offre, ainsi que la remise du fichier de programmation.",
      },
      {
        q: "Quel est le poste le plus important dans le budget ?",
        a: "En général, le nombre de points pilotés et le type de commandes. La liste des fonctions est donc la première chose à définir.",
      },
    ],
    related: ["/domotique/villa", "/domotique/knx"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
];
