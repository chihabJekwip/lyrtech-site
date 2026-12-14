import type { ContentPage } from "../types.ts";

/** Cocon solaire : professionnels et particuliers */
export const solairePages: ContentPage[] = [
  {
    path: "/solaire/panneaux-photovoltaiques",
    cocon: "solaire",
    kind: "prestation",
    name: "Panneaux photovoltaïques",
    summary: "Étude de toiture, calepinage, structure et pose des modules photovoltaïques en autoconsommation.",
    keyword: "panneau photovoltaïque",
    audience: "Professionnels et particuliers",
    serviceType: "Installation de panneaux photovoltaïques",
    seo: {
      title: "Panneaux photovoltaïques : étude et installation",
      description:
        "Installation de panneaux photovoltaïques sur villa, bâtiment tertiaire ou industriel au Maroc : étude d'ombrage, calepinage, structure, pose et mise en service.",
    },
    h1: "Installation de panneaux photovoltaïques",
    lead:
      "Un panneau photovoltaïque convertit la lumière du soleil en courant continu ; l'onduleur le transforme en courant alternatif utilisable par le bâtiment. Lyrtech étudie la toiture, les orientations et les ombrages, choisit la structure adaptée et pose les modules pour produire le maximum d'électricité là où elle sera consommée.",
    essentials: [
      "Puissance exprimée en kilowatts-crête (kWc), choisie selon la consommation de journée",
      "Orientation, inclinaison et ombrages étudiés avant le calepinage",
      "Structure adaptée à la toiture et au vent, sans compromettre l'étanchéité",
      "Production estimée à partir de données d'ensoleillement du site",
    ],
    sections: [
      {
        id: "principe",
        title: "Comment fonctionne une installation photovoltaïque",
        blocks: [
          "Les modules sont raccordés en séries (chaînes) vers un onduleur. L'onduleur convertit le courant continu en courant alternatif synchronisé avec le réseau, et l'électricité produite alimente d'abord les appareils du bâtiment. Avec une batterie, une partie de la production est stockée pour le soir ou pour une coupure : ce volet est détaillé sur notre page [onduleur et batterie](/solaire/onduleur-et-batterie).",
          {
            defs: [
              { term: "Puissance crête (kWc)", text: "Puissance d'un module ou d'une installation mesurée dans des conditions normalisées d'ensoleillement et de température. C'est l'unité de référence pour comparer les installations et les prix." },
              { term: "Production (kWh)", text: "Énergie réellement produite sur une période. Elle dépend de la puissance crête, de l'ensoleillement du site, de l'orientation, de l'inclinaison, de la température et des ombrages." },
              { term: "Autoconsommation", text: "Part de la production consommée directement par le bâtiment. C'est elle qui fait baisser la facture." },
            ],
          },
        ],
      },
      {
        id: "toiture",
        title: "L'étude de la toiture",
        blocks: [
          {
            list: [
              "surface utile, en déduisant les acrotères, les édicules, les équipements de climatisation et les passages d'entretien ;",
              "orientation : plein sud pour la production maximale, est-ouest pour étaler la production sur la journée ;",
              "inclinaison des modules, optimisée selon la latitude et l'usage ;",
              "masques proches (acrotères, réservoirs, antennes, arbres) et lointains (bâtiments voisins) ;",
              "état et nature de l'étanchéité ou de la couverture ;",
              "chemin des câbles entre la toiture et le tableau électrique.",
            ],
          },
          "Un module ombragé pénalise toute sa chaîne. Lorsque les ombrages sont inévitables, des optimiseurs ou des micro-onduleurs limitent la perte.",
        ],
      },
      {
        id: "structures",
        title: "Structures et fixations",
        blocks: [
          {
            table: {
              caption: "Types de supports",
              head: ["Support", "Structure", "Point d'attention"],
              rows: [
                ["Toiture terrasse", "Structures inclinées lestées ou fixées", "Charge admissible de la dalle, protection de l'étanchéité, tenue au vent"],
                ["Toiture inclinée", "Rails fixés sur la charpente ou la couverture", "Étanchéité des points de fixation"],
                ["Bac acier industriel", "Fixations adaptées au profil du bac", "Résistance de la couverture, accès sécurisé"],
                ["Ombrière de parking", "Structure porteuse dédiée", "Fondations, hauteur de passage des véhicules"],
                ["Au sol", "Châssis sur plots ou pieux", "Terrain, clôture et protection contre les dégradations"],
              ],
            },
          },
        ],
      },
      {
        id: "dimensionnement",
        title: "Combien de panneaux ?",
        blocks: [
          "La bonne puissance n'est pas celle que le toit permet, mais celle que le bâtiment consomme pendant les heures de soleil. L'étude part des factures d'électricité sur une année et des usages de jour : climatisation, pompe de piscine, équipements de bureau ou de production.",
          "Le cadre de l'autoproduction limite l'électricité injectée sur le réseau à 20 % de la production annuelle : une centrale surdimensionnée produit de l'énergie qui ne sera que partiellement valorisée. Le budget correspondant est détaillé dans notre [guide des prix d'installation de panneaux solaires](/solaire/prix-installation-panneaux-solaires).",
        ],
      },
      {
        id: "production",
        title: "Estimer la production",
        blocks: [
          "La production annuelle est estimée à partir de bases de données d'ensoleillement du site, comme l'outil PVGIS de la Commission européenne, corrigées des pertes : orientation, inclinaison, température, ombrages, câbles et onduleur. Le Maroc bénéficie d'un ensoleillement élevé, mais la chaleur réduit le rendement des modules : leur ventilation par l'arrière compte.",
        ],
      },
      {
        id: "entretien",
        title: "Entretien et suivi",
        blocks: [
          "Une installation photovoltaïque demande peu d'entretien. La poussière et le sable réduisent toutefois la production : un nettoyage périodique, à l'eau et sans produit abrasif, se planifie selon l'environnement. L'application de suivi compare la production réelle à la production attendue et signale une chaîne ou un onduleur en défaut.",
        ],
      },
    ],
    faq: [
      {
        q: "Quelle puissance installer pour une villa ?",
        a: "Celle qui correspond à votre consommation de journée. L'étude part de vos factures sur une année et de vos usages ; installer plus que nécessaire n'améliore pas la rentabilité.",
      },
      {
        q: "Peut-on poser des panneaux sur une toiture terrasse ?",
        a: "Oui, sur des structures inclinées lestées ou fixées. Nous vérifions la charge admissible et protégeons l'étanchéité.",
      },
      {
        q: "Les panneaux fonctionnent-ils par temps nuageux ?",
        a: "Oui, mais leur production baisse avec la lumière disponible. L'estimation annuelle tient compte des variations saisonnières.",
      },
      {
        q: "Faut-il nettoyer les panneaux ?",
        a: "Oui, périodiquement, car la poussière réduit la production. La fréquence dépend de l'environnement : zone urbaine, agricole, côtière ou désertique.",
      },
    ],
    related: ["/solaire/onduleur-et-batterie", "/solaire/prix-installation-panneaux-solaires"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/solaire/onduleur-et-batterie",
    cocon: "solaire",
    kind: "prestation",
    name: "Onduleur solaire et batterie",
    summary: "Onduleurs réseau, hybrides ou autonomes, batteries lithium, secours des circuits prioritaires et protections.",
    keyword: "onduleur solaire",
    audience: "Professionnels et particuliers",
    serviceType: "Installation d'onduleurs solaires et de batteries de stockage",
    seo: {
      title: "Onduleur solaire et batterie : bien choisir",
      description:
        "Onduleur solaire réseau, hybride ou autonome, batteries lithium et secours en cas de coupure : choix, dimensionnement et installation au Maroc.",
    },
    h1: "Onduleur solaire et batterie de stockage",
    lead:
      "L'onduleur est le cœur d'une installation solaire : il convertit le courant continu des panneaux en courant alternatif et pilote, s'il est hybride, la charge et la décharge de la batterie. Lyrtech choisit l'onduleur et la batterie selon votre consommation, vos besoins de secours en cas de coupure et l'alimentation du bâtiment, monophasée ou triphasée.",
    essentials: [
      "Onduleur réseau : simple et efficace, mais il s'arrête lors d'une coupure",
      "Onduleur hybride : gère une batterie et secourt les circuits prioritaires",
      "Batteries lithium fer phosphate : nombreux cycles et décharge profonde",
      "Protections côté continu et côté alternatif dimensionnées avec l'installation",
    ],
    sections: [
      {
        id: "types",
        title: "Les trois familles d'onduleurs",
        blocks: [
          {
            table: {
              caption: "Onduleur réseau, hybride ou autonome",
              head: ["Type", "Fonctionnement", "Pour qui"],
              rows: [
                ["Réseau", "Injecte la production dans l'installation du bâtiment, synchronisé au réseau ; s'arrête par sécurité en cas de coupure", "Bâtiments raccordés, consommation de journée, sans besoin de secours"],
                ["Hybride", "Gère panneaux, batterie et réseau ; alimente les circuits prioritaires pendant une coupure", "Villas et locaux qui veulent consommer le soir et garder le courant lors des coupures"],
                ["Autonome", "Fonctionne sans réseau, avec batterie et souvent un groupe électrogène d'appoint", "Sites isolés non raccordés"],
              ],
            },
          },
          "À ces familles s'ajoutent les micro-onduleurs et les optimiseurs, installés sous chaque panneau, utiles lorsque la toiture présente des ombrages ou plusieurs orientations.",
        ],
      },
      {
        id: "choisir",
        title: "Les critères de choix d'un onduleur",
        blocks: [
          {
            defs: [
              { term: "Puissance", text: "Adaptée à la puissance crête des panneaux et aux appels de puissance des appareils à secourir." },
              { term: "Monophasé ou triphasé", text: "L'onduleur suit l'alimentation du bâtiment. En triphasé, la répartition de la production et du secours sur les phases se vérifie." },
              { term: "Entrées MPPT", text: "Chaque entrée suit le point de puissance maximale d'une chaîne : il en faut une par orientation de toiture." },
              { term: "Secours", text: "Sur un onduleur hybride, la puissance disponible en secours et le temps de basculement conditionnent les appareils que l'on peut alimenter pendant une coupure." },
              { term: "Supervision", text: "Application de suivi de la production, de la consommation et de l'état de la batterie." },
            ],
          },
        ],
      },
      {
        id: "batterie",
        title: "La batterie : utile, mais pas toujours nécessaire",
        blocks: [
          "Sans batterie, l'électricité produite est consommée en journée, et le surplus éventuel est injecté dans la limite autorisée. La batterie devient intéressante lorsque la consommation du soir est importante, ou lorsque les coupures de courant gênent l'activité ou la vie quotidienne.",
          {
            list: [
              "capacité exprimée en kilowattheures (kWh), choisie selon la consommation à couvrir après le coucher du soleil ou pendant une coupure ;",
              "technologie lithium fer phosphate (LiFePO4), aujourd'hui la plus répandue pour le stockage résidentiel et tertiaire : bon nombre de cycles et décharge profonde ;",
              "système de gestion (BMS) qui protège les cellules et communique avec l'onduleur ;",
              "emplacement ventilé, à l'abri de la chaleur, accessible pour l'entretien.",
            ],
          },
        ],
      },
      {
        id: "secours",
        title: "Garder le courant pendant une coupure",
        blocks: [
          "Avec un onduleur hybride, les circuits jugés prioritaires (éclairage, réfrigérateur, réseau internet, pompe, alarme, caméras) sont regroupés dans un tableau secouru. Pendant une coupure, ils restent alimentés par la batterie et les panneaux. La climatisation et les gros appareils restent en général sur le tableau normal, pour ne pas vider la batterie en quelques minutes.",
        ],
      },
      {
        id: "protections",
        title: "Protections et raccordement",
        blocks: [
          {
            list: [
              "côté continu : sectionneur, parafoudre et, selon le nombre de chaînes, fusibles ;",
              "côté alternatif : disjoncteur, protection différentielle adaptée et parafoudre ;",
              "mise à la terre des structures et des masses ;",
              "étiquetage des points de coupure pour les interventions et les secours ;",
              "raccordement au tableau du bâtiment, mis à niveau si nécessaire.",
            ],
          },
          "Le choix de l'onduleur et de la batterie se fait avec celui des [panneaux photovoltaïques](/solaire/panneaux-photovoltaiques). Leur poids dans le budget est détaillé dans notre [guide des prix](/solaire/prix-installation-panneaux-solaires).",
        ],
      },
      {
        id: "pilotage",
        title: "Piloter les consommations",
        blocks: [
          "Pour consommer davantage pendant les heures de production, certains usages peuvent être déclenchés automatiquement quand les panneaux produisent : chauffe-eau, pompe de piscine, recharge d'un véhicule. C'est le rôle de la [domotique](/metiers/domotique) couplée à l'onduleur.",
        ],
      },
    ],
    faq: [
      {
        q: "Un onduleur solaire fonctionne-t-il pendant une coupure de courant ?",
        a: "Un onduleur réseau s'arrête par sécurité. Un onduleur hybride avec batterie continue d'alimenter les circuits prioritaires.",
      },
      {
        q: "Quelle capacité de batterie choisir ?",
        a: "Celle qui couvre la consommation à assurer le soir ou pendant une coupure. Elle se calcule à partir de la liste des appareils à secourir et de leur durée d'utilisation.",
      },
      {
        q: "Peut-on ajouter une batterie plus tard ?",
        a: "Oui, si l'onduleur installé est hybride ou compatible. C'est un point à décider dès le départ pour éviter de changer d'onduleur.",
      },
      {
        q: "Où installer l'onduleur et la batterie ?",
        a: "Dans un local ventilé, à l'abri du soleil et de la chaleur, près du tableau électrique et accessible pour l'entretien.",
      },
    ],
    related: ["/solaire/panneaux-photovoltaiques", "/solaire/prix-installation-panneaux-solaires"],
    published: "2026-12-13",
    updated: "2026-12-13",
  },
  {
    path: "/solaire/prix-installation-panneaux-solaires",
    cocon: "solaire",
    kind: "guide-prix",
    name: "Prix d'une installation solaire",
    summary: "Ce qui fait varier le prix d'une installation photovoltaïque, le poids de la batterie et le cadre de l'autoproduction.",
    keyword: "panneau solaire maroc prix",
    audience: "Particuliers et professionnels",
    seo: {
      title: "Prix d'une installation solaire : ce qui le fait varier",
      description:
        "Panneaux solaires au Maroc : ce qui fait varier le prix d'une installation photovoltaïque (puissance, onduleur, batterie, toiture) et comment obtenir un devis.",
    },
    h1: "Prix d'une installation de panneaux solaires : ce qui fait varier le budget",
    lead:
      "Le prix d'une installation solaire dépend d'abord de sa puissance, puis du type d'onduleur, de la présence d'une batterie, de la toiture et de l'état de l'installation électrique existante. Ce guide détaille chacun de ces facteurs pour vous aider à préparer votre projet ; le prix de votre installation est établi sur devis, après étude de votre consommation et de votre toiture.",
    essentials: [
      "La puissance installée est le premier facteur de prix",
      "La batterie est un poste à part, à ajouter seulement si elle est utile",
      "La toiture, la structure et le tableau électrique font varier le budget",
      "Une installation bien dimensionnée est plus rentable qu'une installation plus grande",
    ],
    sections: [
      {
        id: "puissance",
        title: "La puissance, premier facteur de prix",
        blocks: [
          "Une installation photovoltaïque se compare en kilowatts-crête (kWc). Plus la puissance est élevée, plus il faut de panneaux, de structure et de câbles, et plus l'onduleur est puissant. Le prix par kWc baisse en général quand la puissance augmente, car certains postes (étude, raccordement, onduleur) ne sont pas proportionnels.",
          "La bonne puissance n'est pas la plus grande que le toit permet, mais celle qui correspond à votre consommation de journée. Les règles du dimensionnement sont expliquées sur notre page [panneaux photovoltaïques](/solaire/panneaux-photovoltaiques).",
        ],
      },
      {
        id: "postes",
        title: "Ce qui compose le prix d'une installation",
        blocks: [
          {
            table: {
              caption: "Ce qui compose le prix d'une installation photovoltaïque",
              head: ["Poste", "Ce qui fait varier le prix"],
              rows: [
                ["Modules photovoltaïques", "Puissance totale, technologie, rendement, garanties du fabricant"],
                ["Onduleur", "Réseau, hybride ou autonome ; monophasé ou triphasé ; puissance ; micro-onduleurs ou optimiseurs en cas d'ombrage"],
                ["Batterie", "Capacité en kWh, technologie, puissance de secours souhaitée"],
                ["Structure", "Toiture terrasse, inclinée, bac acier, ombrière ou sol ; exposition au vent"],
                ["Électricité", "Protections côté continu et alternatif, câbles, distance entre le toit et le tableau, tableau secouru"],
                ["Mise à niveau du tableau", "État de l'installation existante, place disponible, protections à ajouter"],
                ["Pose", "Accès à la toiture, hauteur, moyens de levage"],
                ["Suivi", "Application de supervision, compteur de production ou de consommation"],
              ],
            },
          },
          "Les choix techniques derrière ces postes sont détaillés sur nos pages [panneaux photovoltaïques](/solaire/panneaux-photovoltaiques) et [onduleur et batterie](/solaire/onduleur-et-batterie).",
        ],
      },
      {
        id: "batterie",
        title: "Le poids de la batterie",
        blocks: [
          "Le stockage est un poste important, proportionnel à la capacité choisie. Avant de l'ajouter, posez-vous deux questions : consommez-vous beaucoup après le coucher du soleil ? Les coupures de courant vous gênent-elles ? Si la réponse est non, une installation sans batterie, dimensionnée sur la consommation de journée, est en général la plus rentable. Une batterie peut aussi être ajoutée plus tard si l'onduleur choisi le permet.",
        ],
      },
      {
        id: "toiture",
        title: "Toiture, structure et installation existante",
        blocks: [
          {
            list: [
              "une toiture terrasse demande des structures inclinées, lestées ou fixées, et une attention particulière à l'étanchéité ;",
              "une toiture difficile d'accès ou haute peut exiger des moyens de levage ;",
              "une grande distance entre le toit et le tableau électrique allonge les câbles ;",
              "un tableau électrique ancien ou saturé peut devoir être mis à niveau pour accueillir la centrale ;",
              "des ombrages peuvent justifier des optimiseurs ou des micro-onduleurs.",
            ],
          },
        ],
      },
      {
        id: "reglementation",
        title: "Le cadre de l'autoproduction en 2026",
        blocks: [
          "La loi 82-21 relative à l'autoproduction d'électricité, promulguée en février 2023, est devenue applicable avec la publication de son décret d'application (n° 2-25-100) au Bulletin officiel en mars 2026 et les décisions de l'Autorité nationale de régulation de l'électricité (ANRE) publiées au début de 2026. Selon la presse économique :",
          {
            list: [
              "l'électricité injectée sur le réseau est plafonnée à 20 % de la production annuelle ;",
              "les installations de moins de 11 kW relèvent d'une déclaration ou d'une convention de raccordement avec le distributeur, sans frais ;",
              "au-delà de 11 kW et jusqu'à 5 MW, une convention de raccordement avec le gestionnaire de réseau est requise.",
            ],
          },
          "Le plafond d'injection est une raison de plus de dimensionner l'installation sur la consommation. Vérifiez les conditions en vigueur auprès de votre distributeur au moment du projet.",
        ],
      },
      {
        id: "rentabilite",
        title: "Calculer la rentabilité de son projet",
        blocks: [
          "La rentabilité ne dépend pas du prix seul. Elle se calcule à partir de trois données propres à votre bâtiment :",
          {
            ol: [
              "la production annuelle estimée de l'installation, en kWh ;",
              "la part de cette production que vous consommez réellement (autoconsommation) ;",
              "le prix du kWh que vous n'achetez plus au réseau, selon votre tarif.",
            ],
          },
          "L'économie annuelle est le produit de l'énergie autoconsommée par le prix du kWh évité. Le délai de retour s'obtient en divisant le coût de l'installation par cette économie. C'est pourquoi une installation bien dimensionnée, dont presque toute la production est consommée, est plus rentable qu'une installation plus grande.",
        ],
      },
      {
        id: "devis",
        title: "Obtenir un devis",
        blocks: [
          "Pour établir un devis, nous avons besoin de vos factures d'électricité sur une année, de photos ou d'un plan de la toiture et de vos projets (climatisation, piscine, véhicule électrique, extension). Pour l'ensemble du métier, voir notre page [solaire photovoltaïque](/metiers/solaire).",
        ],
      },
    ],
    faq: [
      {
        q: "Combien coûte une installation solaire pour une villa au Maroc ?",
        a: "Le prix dépend surtout de la puissance installée, du type d'onduleur, de la batterie éventuelle et de la toiture. Il est établi sur devis, après étude de votre consommation et de votre toit.",
      },
      {
        q: "Le prix par kWc est-il le même pour toutes les installations ?",
        a: "Non. Il baisse en général quand la puissance augmente, car l'étude, le raccordement et une partie de l'électricité ne sont pas proportionnels à la puissance.",
      },
      {
        q: "En combien de temps une installation est-elle rentabilisée ?",
        a: "Cela dépend surtout de la part de la production que vous consommez et de votre tarif d'électricité. Une installation dimensionnée sur la consommation de journée se rentabilise plus vite.",
      },
      {
        q: "La batterie fait-elle beaucoup varier le prix ?",
        a: "Oui : c'est un poste à part, proportionnel à la capacité. Elle n'est utile que si vous consommez beaucoup le soir ou si les coupures vous gênent.",
      },
    ],
    related: ["/solaire/panneaux-photovoltaiques", "/solaire/onduleur-et-batterie"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
];
