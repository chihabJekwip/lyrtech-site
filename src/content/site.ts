/**
 * Tout le contenu éditorial du site est ici.
 * Les valeurs entre crochets [ ... ] sont à compléter ou à valider par Lyrtech avant la mise en ligne.
 */

export const company = {
  name: "Lyrtech",
  legalName: "Lyrtech SARL",
  description:
    "Lyrtech conçoit et installe l'électricité, les réseaux, l'audiovisuel, le solaire et la domotique des villas, bureaux et commerces à Casablanca.",
  phoneDisplay: "06 07 97 30 35",
  phoneHref: "tel:+212607973035",
  phoneE164: "+212607973035",
  whatsappNumber: "212607973035",
  email: "direction.lyrtech@gmail.com",
  address: {
    street: "27, Lot Kobi",
    locality: "Dar Bouazza",
    city: "Casablanca",
    region: "Casablanca-Settat",
    postalCode: "27223",
    country: "MA",
    countryName: "Maroc",
  },
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=27%20Lot%20Kobi%20Dar%20Bouazza%20Casablanca",
  facebookUrl: "https://www.facebook.com/LYRTECH.SARL/",
  serviceArea: "Casablanca, Dar Bouazza et environs [zone à confirmer]",
  hours: "[Horaires à compléter]",
} as const;

export function whatsappLink(message = "Bonjour Lyrtech, je souhaite un devis pour mon projet.") {
  return `https://wa.me/${company.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export type MetierSlug = "courant-fort" | "courant-faible" | "audiovisuel" | "solaire-domotique";
export type ConnectorKind = "power" | "rj45" | "hdmi" | "mc4";
export type IconName =
  | "panel"
  | "cable"
  | "bulb"
  | "shield"
  | "network"
  | "camera"
  | "badge"
  | "alarm"
  | "meeting"
  | "speaker"
  | "screen"
  | "cinema"
  | "solar"
  | "battery"
  | "home"
  | "phone";

export interface Prestation {
  title: string;
  text: string;
  icon: IconName;
}

export interface Metier {
  slug: MetierSlug;
  name: string;
  /** Couleur du flux dans la scène 3D et des repères du métier */
  color: string;
  connector: ConnectorKind;
  connectorLabel: string;
  title: string;
  intro: string;
  summary: string;
  step: { title: string; text: string; items: string[] };
  prestations: Prestation[];
  domains: { villa: string; pro: string };
  visual: { label: string; hint: string };
  seo: { title: string; description: string };
}

export const metiers: Metier[] = [
  {
    slug: "courant-fort",
    name: "Courant fort",
    color: "#F5B83D",
    connector: "power",
    connectorLabel: "Fiche de puissance",
    title: "L'énergie distribuée, du compteur au dernier point lumineux.",
    intro:
      "Nous dimensionnons, câblons et mettons en service les installations électriques des villas, bureaux et commerces : tableaux, distribution, éclairage et circuits spécialisés.",
    summary: "Tableaux électriques, distribution, éclairage et mise en conformité.",
    step: {
      title: "L'énergie arrive au tableau, puis à chaque étage.",
      text: "Tableaux, distribution et éclairage : nous dimensionnons et câblons l'installation qui alimente tout le reste.",
      items: ["Tableaux électriques et TGBT", "Distribution et câblage", "Éclairage intérieur et extérieur", "Mise en conformité"],
    },
    prestations: [
      {
        title: "Tableaux électriques et TGBT",
        text: "Du coffret de villa au tableau général basse tension : conception, câblage et repérage de chaque circuit.",
        icon: "panel",
      },
      {
        title: "Distribution et câblage",
        text: "Chemins de câbles, gaines et circuits dimensionnés selon vos usages et vos puissances.",
        icon: "cable",
      },
      {
        title: "Éclairage intérieur et extérieur",
        text: "Éclairage d'ambiance et technique, façades, jardins et abords de piscine.",
        icon: "bulb",
      },
      {
        title: "Mise en conformité",
        text: "Diagnostic de l'installation existante et remise aux normes, pièce par pièce ou en une fois.",
        icon: "shield",
      },
    ],
    domains: {
      villa: "Une installation sûre et évolutive, pensée pièce par pièce, du tableau jusqu'aux extérieurs.",
      pro: "Distribution par étage, éclairage des plateaux et des locaux techniques, travaux organisés autour de votre activité.",
    },
    visual: {
      label: "Armoire électrique",
      hint: "Faites glisser pour tourner l'armoire. Cliquez sur un disjoncteur pour le basculer.",
    },
    seo: {
      title: "Courant fort : tableaux, distribution et éclairage",
      description:
        "Tableaux électriques, TGBT, distribution, éclairage et mise en conformité pour villas, bureaux et commerces à Casablanca.",
    },
  },
  {
    slug: "courant-faible",
    name: "Courant faible",
    color: "#4CC3FF",
    connector: "rj45",
    connectorLabel: "Connecteur RJ45",
    title: "Les réseaux qui relient, surveillent et protègent.",
    intro:
      "Réseau informatique, Wi-Fi, vidéosurveillance, contrôle d'accès et alarme : nous concevons et installons les réseaux de communication et de sécurité de vos bâtiments.",
    summary: "Réseau informatique, vidéosurveillance, contrôle d'accès et alarme.",
    step: {
      title: "Le réseau relie chaque pièce et veille sur le bâtiment.",
      text: "Données, Wi-Fi, caméras et accès : un réseau structuré, centralisé dans une baie et simple à faire évoluer.",
      items: ["Réseau informatique et Wi-Fi", "Vidéosurveillance", "Contrôle d'accès et interphonie", "Systèmes d'alarme"],
    },
    prestations: [
      {
        title: "Réseau informatique et Wi-Fi",
        text: "Câblage structuré, baies de brassage et couverture Wi-Fi de chaque espace.",
        icon: "network",
      },
      {
        title: "Vidéosurveillance",
        text: "Caméras intérieures et extérieures, enregistrement et consultation à distance.",
        icon: "camera",
      },
      {
        title: "Contrôle d'accès et interphonie",
        text: "Badges, digicodes, visiophones et gestion des entrées.",
        icon: "badge",
      },
      {
        title: "Systèmes d'alarme",
        text: "Détection d'intrusion, sirènes et alertes envoyées sur votre téléphone.",
        icon: "alarm",
      },
    ],
    domains: {
      villa: "Caméras, alarme, visiophone et un Wi-Fi qui couvre toute la maison, jardin compris.",
      pro: "Câblage structuré des postes, baie centralisée, accès par badge et vidéosurveillance des locaux.",
    },
    visual: {
      label: "Baie de brassage 19 pouces",
      hint: "Faites glisser pour tourner la baie. Survolez un équipement pour le sortir et l'identifier.",
    },
    seo: {
      title: "Courant faible : réseau, vidéosurveillance et contrôle d'accès",
      description:
        "Réseau informatique, Wi-Fi, vidéosurveillance, contrôle d'accès, interphonie et alarme à Casablanca.",
    },
  },
  {
    slug: "audiovisuel",
    name: "Audiovisuel",
    color: "#A98BFF",
    connector: "hdmi",
    connectorLabel: "Connecteur HDMI",
    title: "Le son et l'image, intégrés à vos espaces.",
    intro:
      "Salles de réunion, sonorisation, écrans et home cinéma : nous installons et intégrons les équipements audiovisuels pour qu'ils se fondent dans vos espaces et se pilotent simplement.",
    summary: "Salles de réunion, sonorisation, écrans et home cinéma.",
    step: {
      title: "Une salle de réunion prête en un geste.",
      text: "Écrans, son et visioconférence intégrés, câblés et réglés pour une prise en main immédiate.",
      items: ["Salles de réunion et visioconférence", "Sonorisation", "Écrans et affichage dynamique", "Home cinéma et multiroom"],
    },
    prestations: [
      {
        title: "Salles de réunion et visioconférence",
        text: "Écran, caméra, micros et partage d'écran réunis dans un système simple à utiliser.",
        icon: "meeting",
      },
      {
        title: "Sonorisation",
        text: "Diffusion du son dans les bureaux, commerces, restaurants et espaces extérieurs.",
        icon: "speaker",
      },
      {
        title: "Écrans et affichage dynamique",
        text: "Écrans d'accueil, murs d'images et diffusion de vos contenus.",
        icon: "screen",
      },
      {
        title: "Home cinéma et multiroom",
        text: "Projection, enceintes encastrées et musique dans chaque pièce de la maison.",
        icon: "cinema",
      },
    ],
    domains: {
      villa: "Home cinéma, enceintes encastrées et musique pilotée depuis votre téléphone.",
      pro: "Salles de réunion équipées, sonorisation des espaces et écrans d'information.",
    },
    visual: {
      label: "Salle de réunion",
      hint: "Choisissez un mode pour voir la salle s'adapter.",
    },
    seo: {
      title: "Audiovisuel : salles de réunion, sonorisation et home cinéma",
      description:
        "Installation et intégration audiovisuelle : visioconférence, sonorisation, écrans, affichage dynamique et home cinéma à Casablanca.",
    },
  },
  {
    slug: "solaire-domotique",
    name: "Solaire et domotique",
    color: "#B5D334",
    connector: "mc4",
    connectorLabel: "Connecteur solaire MC4",
    title: "Un bâtiment qui produit son énergie et la pilote.",
    intro:
      "Panneaux photovoltaïques, onduleurs et stockage d'un côté, pilotage de l'éclairage, des volets et de la climatisation de l'autre : nous rendons votre bâtiment plus autonome et plus simple à vivre.",
    summary: "Panneaux photovoltaïques, stockage et pilotage de la maison.",
    step: {
      title: "Le toit produit, la maison s'adapte.",
      text: "Panneaux, onduleur et batterie alimentent le bâtiment. La domotique pilote l'éclairage, les volets et la climatisation.",
      items: [
        "Panneaux photovoltaïques",
        "Onduleurs et stockage",
        "Pilotage de l'éclairage, des volets et de la climatisation",
        "Scénarios et contrôle à distance",
      ],
    },
    prestations: [
      {
        title: "Panneaux photovoltaïques",
        text: "Étude du toit, dimensionnement et pose des panneaux, sur villa comme sur bâtiment professionnel.",
        icon: "solar",
      },
      {
        title: "Onduleurs et stockage",
        text: "Conversion de l'énergie produite et batteries pour l'utiliser une fois le soleil couché.",
        icon: "battery",
      },
      {
        title: "Pilotage de la maison",
        text: "Éclairage, volets, climatisation et prises commandés depuis un interrupteur ou une application.",
        icon: "home",
      },
      {
        title: "Scénarios et contrôle à distance",
        text: "Départ, retour, nuit, vacances : la maison suit vos habitudes, même quand vous êtes loin.",
        icon: "phone",
      },
    ],
    domains: {
      villa: "Produire une partie de votre électricité et piloter la maison depuis votre téléphone.",
      pro: "Produire sur le toit une partie de l'énergie consommée et automatiser l'éclairage et la climatisation.",
    },
    visual: {
      label: "Toiture solaire",
      hint: "Faites glisser le curseur pour changer l'heure de la journée.",
    },
    seo: {
      title: "Solaire et domotique : photovoltaïque, stockage et maison connectée",
      description:
        "Panneaux photovoltaïques, onduleurs, batteries et domotique (éclairage, volets, climatisation, scénarios) à Casablanca.",
    },
  },
];

/** Libellé des liens vers chaque page métier */
export const metierLinkLabel: Record<MetierSlug, string> = {
  "courant-fort": "Voir le courant fort",
  "courant-faible": "Voir le courant faible",
  audiovisuel: "Voir l'audiovisuel",
  "solaire-domotique": "Voir le solaire et la domotique",
};

export function getMetier(slug: string) {
  return metiers.find((m) => m.slug === slug);
}

/** Les trois symboles du logo, tels que Lyrtech les définit */
export const engagements = [
  {
    key: "brain",
    symbol: "Le cerveau",
    title: "L'ingénierie",
    text: "Chaque projet commence par une étude : relevés, dimensionnement, plans et choix du matériel.",
  },
  {
    key: "bulb",
    symbol: "L'ampoule",
    title: "Le métier",
    text: "Nos équipes installent et raccordent, avec le soin qu'exige une installation faite pour durer.",
  },
  {
    key: "hands",
    symbol: "Les mains",
    title: "Le service",
    text: "Mise en service, prise en main et un interlocuteur qui reste joignable après la livraison.",
  },
] as const;

export const methode = [
  { title: "Visite et étude", text: "Nous venons sur place, écoutons votre besoin et relevons l'existant." },
  { title: "Conception et devis", text: "Plans, dimensionnement, choix du matériel et devis détaillé." },
  { title: "Installation", text: "Pose, câblage et raccordement par nos équipes, selon le planning convenu." },
  { title: "Mise en service", text: "Essais, réglages et prise en main avec vous." },
  { title: "Suivi", text: "Nous restons joignables pour l'entretien et les évolutions." },
];

export type BuildingKind = "villa" | "pro";

export interface Project {
  slug: string;
  title: string;
  place: string;
  year: string;
  building: BuildingKind;
  metiers: MetierSlug[];
  summary: string;
}

/** Remplacer par les vrais chantiers (et ajouter des photos dans /public/realisations). */
export const projects: Project[] = [
  {
    slug: "projet-1",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "villa",
    metiers: ["courant-fort", "solaire-domotique"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
  {
    slug: "projet-2",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "pro",
    metiers: ["courant-faible", "audiovisuel"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
  {
    slug: "projet-3",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "villa",
    metiers: ["courant-fort", "courant-faible", "audiovisuel"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
  {
    slug: "projet-4",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "pro",
    metiers: ["courant-fort", "courant-faible"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
  {
    slug: "projet-5",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "villa",
    metiers: ["solaire-domotique"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
  {
    slug: "projet-6",
    title: "[Nom du projet]",
    place: "[Quartier, ville]",
    year: "[Année]",
    building: "pro",
    metiers: ["audiovisuel"],
    summary: "[En deux lignes : le bâtiment, le besoin du client et ce que Lyrtech a installé.]",
  },
];

export const nav = [
  { href: "/realisations", label: "Réalisations" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
] as const;
