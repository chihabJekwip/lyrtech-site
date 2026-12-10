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
  serviceArea: "Casablanca, Dar Bouazza et environs",
  hours: "À fournir",
} as const;

export function whatsappLink(message = "Bonjour Lyrtech, je souhaite un devis pour mon projet.") {
  return `https://wa.me/${company.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export type MetierSlug = "courant-fort" | "courant-faible" | "audiovisuel" | "solaire-domotique";

export interface Prestation {
  title: string;
  text: string;
}

export interface Metier {
  slug: MetierSlug;
  name: string;
  /** Couleur du repère du métier (une seule teinte pour les quatre) */
  color: string;
  title: string;
  intro: string;
  summary: string;
  step: { title: string; text: string; items: string[] };
  prestations: Prestation[];
  domains: { villa: string; pro: string };
  /** Photo d'illustration (banque d'images) en attendant les photos de chantiers Lyrtech */
  photo: { src: string; alt: string; position: string };
  faq: { q: string; a: string }[];
  seo: { title: string; description: string };
}

export const metiers: Metier[] = [
  {
    slug: "courant-fort",
    name: "Courant fort",
    color: "#0A2A21",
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
      },
      {
        title: "Distribution et câblage",
        text: "Chemins de câbles, gaines et circuits dimensionnés selon vos usages et vos puissances.",
      },
      {
        title: "Éclairage intérieur et extérieur",
        text: "Éclairage d'ambiance et technique, façades, jardins et abords de piscine.",
      },
      {
        title: "Mise en conformité",
        text: "Diagnostic de l'installation existante et remise aux normes, pièce par pièce ou en une fois.",
      },
    ],
    domains: {
      villa: "Une installation sûre et évolutive, pensée pièce par pièce, du tableau jusqu'aux extérieurs.",
      pro: "Distribution par étage, éclairage des plateaux et des locaux techniques, travaux organisés autour de votre activité.",
    },
    photo: { src: "/photos/courant-fort.webp", alt: "Tableau électrique câblé, encastré dans un mur", position: "38% 50%" },
    faq: [
      { q: "Faut-il refaire toute l'installation pour une mise en conformité ?", a: "Pas forcément. Nous commençons par un diagnostic de l'installation existante, puis nous proposons une remise aux normes en une fois ou pièce par pièce, selon l'état des circuits et votre budget." },
      { q: "Intervenez-vous sur un bâtiment occupé ?", a: "Oui. Les travaux sont planifiés avec vous, zone par zone, pour limiter les coupures et maintenir votre activité ou votre vie quotidienne." },
      { q: "Que comprend le devis ?", a: "Le devis suit une visite sur place. Il détaille le matériel, le dimensionnement retenu, les travaux et le planning, avant tout engagement." },
    ],
    seo: {
      title: "Courant fort : tableaux, distribution et éclairage",
      description:
        "Tableaux électriques, TGBT, distribution, éclairage et mise en conformité pour villas, bureaux et commerces à Casablanca.",
    },
  },
  {
    slug: "courant-faible",
    name: "Courant faible",
    color: "#0A2A21",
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
      },
      {
        title: "Vidéosurveillance",
        text: "Caméras intérieures et extérieures, enregistrement et consultation à distance.",
      },
      {
        title: "Contrôle d'accès et interphonie",
        text: "Badges, digicodes, visiophones et gestion des entrées.",
      },
      {
        title: "Systèmes d'alarme",
        text: "Détection d'intrusion, sirènes et alertes envoyées sur votre téléphone.",
      },
    ],
    domains: {
      villa: "Caméras, alarme, visiophone et un Wi-Fi qui couvre toute la maison, jardin compris.",
      pro: "Câblage structuré des postes, baie centralisée, accès par badge et vidéosurveillance des locaux.",
    },
    photo: { src: "/photos/courant-faible.webp", alt: "Technicien raccordant des câbles réseau dans une baie de brassage", position: "62% 50%" },
    faq: [
      { q: "Peut-on consulter les caméras à distance ?", a: "Oui. Les images sont enregistrées sur place et consultables depuis un téléphone ou un ordinateur, avec des accès que vous attribuez vous-même." },
      { q: "Pourquoi centraliser le réseau dans une baie ?", a: "Une baie de brassage regroupe les arrivées de chaque pièce. Chaque prise est repérée, ce qui simplifie les dépannages et les ajouts de postes." },
      { q: "Le Wi-Fi peut-il couvrir le jardin ou plusieurs étages ?", a: "Oui, avec des bornes reliées par câble et placées après un relevé sur place. La couverture est vérifiée à la mise en service." },
    ],
    seo: {
      title: "Courant faible : réseau, vidéosurveillance et contrôle d'accès",
      description:
        "Réseau informatique, Wi-Fi, vidéosurveillance, contrôle d'accès, interphonie et alarme à Casablanca.",
    },
  },
  {
    slug: "audiovisuel",
    name: "Audiovisuel",
    color: "#0A2A21",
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
      },
      {
        title: "Sonorisation",
        text: "Diffusion du son dans les bureaux, commerces, restaurants et espaces extérieurs.",
      },
      {
        title: "Écrans et affichage dynamique",
        text: "Écrans d'accueil, murs d'images et diffusion de vos contenus.",
      },
      {
        title: "Home cinéma et multiroom",
        text: "Projection, enceintes encastrées et musique dans chaque pièce de la maison.",
      },
    ],
    domains: {
      villa: "Home cinéma, enceintes encastrées et musique pilotée depuis votre téléphone.",
      pro: "Salles de réunion équipées, sonorisation des espaces et écrans d'information.",
    },
    photo: { src: "/photos/audiovisuel.webp", alt: "Écran interactif affichant un rapport dans une salle de réunion", position: "30% 40%" },
    faq: [
      { q: "Une salle de réunion peut-elle fonctionner avec Teams, Zoom et Meet ?", a: "Oui. Nous choisissons l'écran, la caméra et les micros selon vos outils de visioconférence, et nous réglons la salle pour un démarrage en un geste." },
      { q: "Les câbles et les enceintes restent-ils visibles ?", a: "Le moins possible. Les passages de câbles sont prévus dès l'étude, et les enceintes peuvent être encastrées dans les plafonds ou les murs." },
      { q: "Formez-vous les utilisateurs ?", a: "Oui. La mise en service se termine par une prise en main avec les personnes qui utiliseront l'installation." },
    ],
    seo: {
      title: "Audiovisuel : salles de réunion, sonorisation et home cinéma",
      description:
        "Installation et intégration audiovisuelle : visioconférence, sonorisation, écrans, affichage dynamique et home cinéma à Casablanca.",
    },
  },
  {
    slug: "solaire-domotique",
    name: "Solaire et domotique",
    color: "#0A2A21",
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
      },
      {
        title: "Onduleurs et stockage",
        text: "Conversion de l'énergie produite et batteries pour l'utiliser une fois le soleil couché.",
      },
      {
        title: "Pilotage de la maison",
        text: "Éclairage, volets, climatisation et prises commandés depuis un interrupteur ou une application.",
      },
      {
        title: "Scénarios et contrôle à distance",
        text: "Départ, retour, nuit, vacances : la maison suit vos habitudes, même quand vous êtes loin.",
      },
    ],
    domains: {
      villa: "Produire une partie de votre électricité et piloter la maison depuis votre téléphone.",
      pro: "Produire sur le toit une partie de l'énergie consommée et automatiser l'éclairage et la climatisation.",
    },
    photo: { src: "/photos/solaire-domotique.webp", alt: "Deux techniciens contrôlant une installation photovoltaïque sur un toit", position: "70% 40%" },
    faq: [
      { q: "Comment dimensionnez-vous une installation solaire ?", a: "À partir de votre consommation, de la surface et de l'orientation du toit. L'étude précise le nombre de panneaux, l'onduleur et, si besoin, la capacité de stockage." },
      { q: "Une batterie est-elle indispensable ?", a: "Non. Sans batterie, l'énergie produite est consommée en journée. La batterie sert à l'utiliser le soir ou pendant une coupure." },
      { q: "La domotique impose-t-elle de refaire l'électricité ?", a: "Pas toujours. Selon l'installation existante, le pilotage de l'éclairage, des volets et de la climatisation peut s'ajouter sans tout recâbler. Nous le vérifions lors de la visite." },
    ],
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
  /** Photo réelle du chantier, dans /public/realisations */
  image: string;
  imageAlt: string;
}

/**
 * Chantiers réels uniquement. Tant que la liste est vide, la page Réalisations l'annonce et le menu ne l'affiche pas.
 * Une fiche utile précise : type de bâtiment, périmètre confié, lieu, année, contraintes et résultat.
 */
export const projects: Project[] = [];

/** Preuves vérifiables. Une valeur vide s'affiche « À fournir » : à compléter par Lyrtech. */
export const proofs: { label: string; value: string; note?: string }[] = [
  { label: "Registre de commerce et ICE", value: "", note: "Numéros publiés en clair" },
  { label: "Assurances", value: "", note: "Responsabilité civile et décennale, assureur et numéro de police" },
  { label: "Création", value: "", note: "Année de création de la société" },
  { label: "Équipe", value: "", note: "Effectif et habilitations électriques" },
];

export const engagements = [
  { title: "Un seul interlocuteur", text: "La même équipe étudie, installe et met en service les quatre réseaux du bâtiment." },
  { title: "Un devis détaillé avant travaux", text: "Matériel, dimensionnement, travaux et planning sont écrits avant tout engagement." },
  { title: "Des essais avec vous", text: "Chaque installation est testée et réglée, puis prise en main en votre présence." },
  { title: "Un dossier à la livraison", text: "Vous recevez les documents de l'installation pour l'entretien et les évolutions." },
];

export const nav: { href: string; label: string }[] = [
  ...(projects.length > 0 ? [{ href: "/realisations", label: "Réalisations" }] : []),
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];
