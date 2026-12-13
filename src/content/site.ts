/**
 * Contenu éditorial du site : société, métiers (pages piliers), méthode, engagements, réalisations.
 * Les pages filles et les guides sont dans src/content/pages/.
 *
 * Règles : aucune information inventée (référence, client, chiffre, délai, garantie, certification, marque, prix de Lyrtech).
 * L'adresse du siège ne sert qu'aux mentions légales : le site n'affiche aucune zone géographique limitative,
 * Lyrtech intervient partout au Maroc.
 */
import type { Faq, MetierSlug } from "./types.ts";
import { withTypo } from "./typo.ts";

export type { MetierSlug } from "./types.ts";

export const company = {
  name: "Lyrtech",
  legalName: "Lyrtech SARL",
  foundingYear: "2021",
  description:
    "Lyrtech réalise les installations électriques, courant faible, audiovisuelles, solaires et domotiques des bâtiments professionnels et des villas, partout au Maroc.",
  phoneDisplay: "06 61 78 26 72",
  phoneHref: "tel:+212661782672",
  phoneE164: "+212661782672",
  whatsappNumber: "212661782672",
  email: "contact@lyrtech.ma",
  address: {
    street: "27, Lot Kobi",
    locality: "Dar Bouazza",
    city: "Casablanca",
    region: "Casablanca-Settat",
    postalCode: "27223",
    country: "MA",
    countryName: "Maroc",
  },
  facebookUrl: "https://www.facebook.com/LYRTECH.SARL/",
} as const;

/** Date de la dernière révision éditoriale des pages sans date propre (accueil, à propos, contact) */
export const SITE_UPDATED = "2026-12-13";

export function whatsappLink(message = "Bonjour Lyrtech, je souhaite un devis pour mon projet.") {
  return `https://wa.me/${company.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export interface Prestation {
  title: string;
  text: string;
  /** Page fille détaillant la prestation */
  href?: string;
}

export interface Metier {
  slug: MetierSlug;
  name: string;
  /** Couleur du repère du métier (une seule teinte pour tous : l'ambre du filament) */
  color: string;
  /** Mot-clé principal visé par la page pilier (non affiché) */
  keyword: string;
  /** Public visé, affiché dans l'en-tête de la page */
  audience: string;
  /** Titre h1 de la page pilier */
  title: string;
  /** Réponse directe en tête de page */
  intro: string;
  /** Une ligne pour les menus et les cartes */
  summary: string;
  /** Étape de la présentation d'accueil */
  step: { title: string; text: string; items: string[] };
  prestations: Prestation[];
  /** Les publics servis, chacun avec ses enjeux */
  publics: { title: string; text: string }[];
  /** Approche technique : ce qui fait la qualité d'une installation de ce métier */
  approach: { title: string; intro: string; points: { title: string; text: string }[] };
  /** Ce que le client reçoit à la fin du chantier */
  deliverables: string[];
  faq: Faq[];
  seo: { title: string; description: string };
}

export const metiers: Metier[] = withTypo<Metier[]>([
  {
    slug: "courant-fort",
    name: "Courant fort",
    color: "#F0B062",
    keyword: "société électricité industrielle",
    audience: "Promoteurs, industriels, bureaux d'études et entreprises générales",
    title: "Courant fort : l'électricité de vos bâtiments, du TGBT au dernier départ.",
    intro:
      "Lyrtech réalise le lot électricité courant fort des bâtiments tertiaires, industriels et résidentiels collectifs : tableau général basse tension, distribution, éclairage, alimentation des équipements techniques et mise en conformité. Nous travaillons sur plans d'exécution, avec bilan de puissance, choix justifié des protections, essais avant mise sous tension et dossier des ouvrages exécutés à la réception.",
    summary: "TGBT, distribution, électricité industrielle et tertiaire, mise en conformité.",
    step: {
      title: "L'énergie part du TGBT et alimente chaque étage.",
      text: "Tableaux, distribution, éclairage et alimentation des équipements : le lot qui fait fonctionner tous les autres.",
      items: ["TGBT et tableaux divisionnaires", "Distribution et chemins de câbles", "Électricité industrielle et tertiaire", "Mise en conformité"],
    },
    prestations: [
      {
        title: "TGBT et tableaux divisionnaires",
        text: "Conception, montage et raccordement du tableau général basse tension et des tableaux d'étage ou de zone, avec repérage complet des départs.",
        href: "/courant-fort/tgbt-distribution",
      },
      {
        title: "Distribution et chemins de câbles",
        text: "Colonnes montantes, chemins de câbles, canalisations et câbles dimensionnés selon les puissances, les longueurs et le mode de pose.",
        href: "/courant-fort/tgbt-distribution",
      },
      {
        title: "Électricité industrielle et tertiaire",
        text: "Plateaux de bureaux, commerces, ateliers, entrepôts et lignes de production : éclairage, prises de courant, prises de force et alimentation des machines.",
        href: "/courant-fort/electricite-industrielle-tertiaire",
      },
      {
        title: "Éclairage normal et de sécurité",
        text: "Éclairage des locaux, des circulations, des parkings et des extérieurs, éclairage de sécurité des issues et des cheminements d'évacuation.",
        href: "/courant-fort/electricite-industrielle-tertiaire",
      },
      {
        title: "Alimentation des équipements techniques",
        text: "Raccordement de la climatisation, de la ventilation, des pompes, des ascenseurs, des portails et des installations des autres lots.",
      },
      {
        title: "Mise en conformité",
        text: "Diagnostic d'une installation existante, traitement des écarts relevés par un bureau de contrôle et remise à niveau des tableaux et des circuits.",
        href: "/courant-fort/mise-en-conformite",
      },
    ],
    publics: [
      {
        title: "Promoteurs et maîtres d'ouvrage",
        text: "Un lot électricité tenu dans le planning du gros œuvre et des corps d'état secondaires, des réservations jusqu'à la réception, avec un seul interlocuteur pour le courant fort et le courant faible.",
      },
      {
        title: "Industriels et exploitants de sites",
        text: "Des installations pensées pour la continuité de production : sélectivité des protections, départs dédiés aux machines, interventions planifiées en site occupé.",
      },
      {
        title: "Bureaux d'études et architectes",
        text: "Une exécution fidèle aux pièces écrites et aux plans, des questions techniques posées tôt, et des plans d'exécution soumis au visa avant les travaux.",
      },
      {
        title: "Entreprises générales",
        text: "Un lot électricité chiffré sur la base du dossier de consultation (CPS, CCTP, bordereau des prix et plans) et coordonné avec les autres lots sur le chantier.",
      },
    ],
    approach: {
      title: "Ce qui fait une installation courant fort fiable",
      intro:
        "Une installation électrique de bâtiment se juge rarement le jour de la réception : elle se juge à la première extension, au premier défaut, au premier contrôle. Ces points sont traités dès l'exécution.",
      points: [
        {
          title: "Bilan de puissance",
          text: "Puissances installées, coefficients d'utilisation et de simultanéité, réserve pour les extensions : la base du choix de l'arrivée, du TGBT et des sections.",
        },
        {
          title: "Court-circuit et sélectivité",
          text: "Courants de court-circuit calculés à chaque niveau, pouvoirs de coupure adaptés, et sélectivité entre protections pour qu'un défaut ne coupe que le départ concerné.",
        },
        {
          title: "Sections et chutes de tension",
          text: "Câbles dimensionnés selon le courant d'emploi, le mode de pose, le regroupement et la longueur, avec des chutes de tension vérifiées jusqu'aux récepteurs les plus éloignés.",
        },
        {
          title: "Protection des personnes",
          text: "Schéma des liaisons à la terre respecté, prise de terre et liaisons équipotentielles mesurées, dispositifs différentiels adaptés à chaque usage.",
        },
        {
          title: "Repérage et documentation",
          text: "Chaque départ repéré au tableau et sur le câble, schémas mis à jour en fin de chantier : une installation que n'importe quel électricien peut reprendre.",
        },
        {
          title: "Essais avant mise sous tension",
          text: "Continuité des conducteurs de protection, résistance d'isolement, mesure de la prise de terre, déclenchement des différentiels : chaque essai est consigné.",
        },
      ],
    },
    deliverables: [
      "Plans d'exécution et synoptique de distribution soumis au visa",
      "Schémas électriques des tableaux, mis à jour selon l'exécution",
      "Procès-verbaux d'essais et de mesures",
      "Dossier des ouvrages exécutés remis à la réception",
    ],
    faq: [
      {
        q: "Pouvez-vous chiffrer un lot électricité à partir d'un dossier de consultation ?",
        a: "Oui. Transmettez-nous le CPS ou le CCTP, le bordereau des prix (BPDE ou DPGF) et les plans. Nous vérifions la cohérence des quantités et des pièces écrites, nous posons nos questions techniques avant la remise de l'offre et nous chiffrons poste par poste.",
      },
      {
        q: "Réalisez-vous les plans d'exécution ?",
        a: "Oui. À partir du dossier du bureau d'études, nous établissons les plans d'exécution, le synoptique de distribution et les schémas de tableaux, puis nous les soumettons au visa avant de lancer la fabrication et les travaux.",
      },
      {
        q: "Intervenez-vous sur un site en activité ?",
        a: "Oui. Les coupures sont préparées à l'avance, planifiées avec l'exploitant et limitées aux zones concernées. Les basculements de circuits se font sur des créneaux convenus, de nuit ou en fin de semaine si l'activité l'exige.",
      },
      {
        q: "Le courant faible peut-il être confié à la même entreprise ?",
        a: "Oui. Lyrtech réalise aussi le courant faible (vidéosurveillance, contrôle d'accès, interphonie, câblage informatique). Un même intervenant pour les lots CFO et CFA simplifie les cheminements communs et les interfaces. Notre [guide CFO/CFA](/guides/cfo-cfa) détaille ce partage.",
      },
      {
        q: "Un TGBT ancien doit-il être remplacé ?",
        a: "Pas systématiquement. Un diagnostic dit si le tableau peut être conservé et complété, ou s'il faut le remplacer : état des appareillages, pouvoir de coupure face au courant de court-circuit actuel, place disponible, échauffements. Voir notre page sur la [mise en conformité électrique](/courant-fort/mise-en-conformite).",
      },
      {
        q: "Que contient le dossier remis à la réception ?",
        a: "Les plans et schémas conformes à l'exécution, les procès-verbaux d'essais, la liste des équipements installés avec leurs documentations, et le repérage des circuits. C'est la base de toute maintenance et de toute extension future.",
      },
    ],
    seo: {
      title: "Société d'électricité industrielle et tertiaire",
      description:
        "Lot électricité courant fort pour promoteurs, industriels et bureaux d'études : TGBT, distribution, éclairage, mise en conformité. Partout au Maroc.",
    },
  },
  {
    slug: "courant-faible",
    name: "Courant faible",
    color: "#F0B062",
    keyword: "courant faible",
    audience: "Professionnels et particuliers",
    title: "Courant faible : vidéosurveillance, interphonie, contrôle d'accès et réseau.",
    intro:
      "Lyrtech conçoit, câble et met en service les systèmes courant faible des villas, immeubles, bureaux, commerces et sites industriels : caméras de surveillance, interphones et visiophones, contrôle d'accès, alarme anti-intrusion, câblage informatique et Wi-Fi. Ces systèmes partagent la même infrastructure réseau : nous les étudions ensemble pour qu'ils fonctionnent ensemble.",
    summary: "Vidéosurveillance, interphonie, contrôle d'accès, alarme, câblage et Wi-Fi.",
    step: {
      title: "Le réseau relie chaque pièce et veille sur le bâtiment.",
      text: "Caméras, accès, interphones et données : une infrastructure structurée, centralisée dans une baie, simple à faire évoluer.",
      items: ["Vidéosurveillance", "Interphonie et contrôle d'accès", "Alarme anti-intrusion", "Câblage informatique et Wi-Fi"],
    },
    prestations: [
      {
        title: "Vidéosurveillance",
        text: "Caméras IP intérieures et extérieures, enregistreur, stockage dimensionné et consultation sécurisée à distance.",
        href: "/courant-faible/installation-camera-surveillance",
      },
      {
        title: "Interphone et visiophone",
        text: "Platines de rue, moniteurs intérieurs et renvoi d'appel sur smartphone, pour une villa comme pour un immeuble.",
        href: "/courant-faible/interphone-visiophone",
      },
      {
        title: "Contrôle d'accès",
        text: "Badges, claviers, lecteurs et contrôleurs, verrouillage des portes et gestion des droits par horaire et par zone.",
        href: "/courant-faible/controle-d-acces",
      },
      {
        title: "Alarme anti-intrusion",
        text: "Centrale, détecteurs, contacts d'ouverture et sirènes, avec alertes sur téléphone et mise en service partielle la nuit.",
        href: "/courant-faible/alarme",
      },
      {
        title: "Câblage informatique",
        text: "Câblage structuré cuivre et fibre, baies de brassage, repérage et recette de chaque lien.",
        href: "/courant-faible/cablage-informatique",
      },
      {
        title: "Wi-Fi professionnel et résidentiel",
        text: "Bornes reliées par câble, placées après relevé, pour une couverture continue des étages, des plateaux et des extérieurs.",
        href: "/courant-faible/cablage-informatique",
      },
    ],
    publics: [
      {
        title: "Particuliers et villas",
        text: "Caméras sur le périmètre et les accès, visiophone au portail, alarme, et un Wi-Fi qui couvre toute la maison et le jardin.",
      },
      {
        title: "Immeubles, syndics et promoteurs",
        text: "Interphonie collective, contrôle d'accès des halls et des parkings, vidéosurveillance des parties communes dans le respect des règles de la CNDP.",
      },
      {
        title: "Bureaux, commerces et sièges",
        text: "Câblage des postes, baie centralisée, accès par badge, caméras sur les entrées, les caisses et les réserves.",
      },
      {
        title: "Sites industriels et logistiques",
        text: "Surveillance du périmètre, des quais et des parkings, accès des véhicules et du personnel, réseau couvrant les ateliers et les entrepôts.",
      },
    ],
    approach: {
      title: "Une infrastructure commune, pensée avant les équipements",
      intro:
        "La plupart des défauts en courant faible viennent de l'infrastructure : câble inadapté, alimentation sous-dimensionnée, réseau ouvert à tous. Nous traitons ces points avant de choisir une caméra ou un lecteur de badge.",
      points: [
        {
          title: "Une baie, un réseau structuré",
          text: "Toutes les liaisons partent d'une baie de brassage repérée : caméras, bornes Wi-Fi, lecteurs, postes et interphones IP y sont raccordés et documentés.",
        },
        {
          title: "Alimentation PoE et secours",
          text: "Commutateurs PoE dimensionnés sur la consommation réelle des équipements, et onduleur pour que la sûreté continue de fonctionner pendant une coupure.",
        },
        {
          title: "Équipements choisis sur relevé",
          text: "Angle, distance, éclairage de nuit, contre-jour : chaque caméra et chaque lecteur est placé après une visite, pas sur plan seul.",
        },
        {
          title: "Cybersécurité",
          text: "Mots de passe personnels, comptes par utilisateur, réseau de sûreté séparé du réseau bureautique, micrologiciels à jour, accès distant chiffré.",
        },
        {
          title: "Conformité",
          text: "Vidéosurveillance en entreprise ou en copropriété : déclaration à la CNDP, affichage et durée de conservation sont prévus dès l'étude. Voir notre [guide CNDP de la vidéosurveillance](/guides/camera-surveillance-cndp).",
        },
        {
          title: "Recette",
          text: "Chaque lien testé, chaque caméra vérifiée de jour et de nuit, chaque badge essayé : la recette se fait avec vous, sur place.",
        },
      ],
    },
    deliverables: [
      "Plan d'implantation des équipements et repérage de la baie",
      "Rapport de recette des liaisons et des équipements",
      "Comptes administrateur et utilisateurs remis de façon sécurisée",
      "Prise en main des applications avec les utilisateurs",
    ],
    faq: [
      {
        q: "Que regroupe le courant faible dans un bâtiment ?",
        a: "Tous les réseaux qui transportent de l'information plutôt que de l'énergie : vidéosurveillance, interphonie, contrôle d'accès, alarme, câblage informatique, Wi-Fi, téléphonie, sonorisation et télévision. Notre [guide CFO/CFA](/guides/cfo-cfa) explique la différence avec le courant fort.",
      },
      {
        q: "Peut-on consulter les caméras à distance ?",
        a: "Oui. Les images sont enregistrées sur place et consultables depuis un téléphone ou un ordinateur, avec un compte par utilisateur et des droits que vous attribuez. L'accès distant est chiffré.",
      },
      {
        q: "Faut-il déclarer ses caméras à la CNDP ?",
        a: "Une entreprise ou une copropriété qui filme ses locaux ou ses parties communes doit déclarer son système à la CNDP avant sa mise en service. Un particulier qui filme sa propre maison, sans filmer la voie publique ni ses voisins, n'a pas de formalité. Tout est expliqué dans notre [guide vidéosurveillance et CNDP](/guides/camera-surveillance-cndp).",
      },
      {
        q: "Pourquoi centraliser le réseau dans une baie ?",
        a: "La baie regroupe les arrivées de chaque prise et de chaque équipement. Tout est repéré : un dépannage ou l'ajout d'un poste se fait en quelques minutes, sans chercher où passe le câble.",
      },
      {
        q: "Le Wi-Fi peut-il couvrir plusieurs étages et le jardin ?",
        a: "Oui, avec des bornes reliées par câble au réseau et placées après un relevé sur place. Un répéteur sans fil divise le débit ; une borne câblée le conserve.",
      },
      {
        q: "Pouvez-vous reprendre une installation existante ?",
        a: "Oui. Nous faisons l'inventaire de ce qui est en place, vérifions ce qui peut être conservé (câbles, caméras, enregistreur) et proposons de compléter ou de remplacer seulement ce qui doit l'être.",
      },
    ],
    seo: {
      title: "Courant faible : caméras, interphone, accès, réseau",
      description:
        "Vidéosurveillance, interphone et visiophone, contrôle d'accès, alarme, câblage informatique et Wi-Fi pour villas, immeubles et entreprises au Maroc.",
    },
  },
  {
    slug: "audiovisuel",
    name: "Audiovisuel",
    color: "#F0B062",
    keyword: "sonorisation maroc",
    audience: "Professionnels et particuliers",
    title: "Audiovisuel : sonorisation, salles de réunion et home cinéma intégrés.",
    intro:
      "Lyrtech étudie, installe et règle les systèmes audiovisuels des bureaux, hôtels, restaurants, commerces et villas : sonorisation d'ambiance et d'annonces, salles de réunion et de visioconférence, écrans et affichage dynamique, home cinéma et musique multiroom. Le son est réglé sur place, pièce par pièce, et l'ensemble se pilote d'une seule commande.",
    summary: "Sonorisation, salles de réunion, affichage dynamique et home cinéma.",
    step: {
      title: "Le son et l'image, intégrés à vos espaces.",
      text: "Sonorisation, visioconférence, écrans et home cinéma : câblés, réglés et prêts à l'emploi en un geste.",
      items: ["Sonorisation", "Salles de réunion et visioconférence", "Écrans et affichage dynamique", "Home cinéma et multiroom"],
    },
    prestations: [
      {
        title: "Sonorisation",
        text: "Musique d'ambiance et annonces par zones, pour bureaux, commerces, restaurants, hôtels et extérieurs.",
        href: "/audiovisuel/sonorisation",
      },
      {
        title: "Salles de réunion et visioconférence",
        text: "Écran, caméra, micros et partage d'écran réunis dans un système qui démarre en un geste, compatible avec vos outils de visioconférence.",
        href: "/audiovisuel/salle-de-reunion",
      },
      {
        title: "Écrans et affichage dynamique",
        text: "Écrans d'accueil, d'information et murs d'images, alimentés et câblés proprement, avec diffusion programmée de vos contenus.",
      },
      {
        title: "Home cinéma et multiroom",
        text: "Salle dédiée ou salon : projection ou grand écran, son multicanal, enceintes encastrées, musique dans chaque pièce.",
        href: "/audiovisuel/home-cinema",
      },
    ],
    publics: [
      {
        title: "Entreprises et sièges",
        text: "Salles de réunion fiables pour les réunions hybrides, auditoriums, écrans d'accueil et sonorisation des plateaux et des espaces communs.",
      },
      {
        title: "Hôtels, restaurants et commerces",
        text: "Une ambiance sonore homogène, des zones réglées séparément, des annonces intelligibles et une commande simple pour le personnel.",
      },
      {
        title: "Particuliers et villas",
        text: "Home cinéma, enceintes invisibles, musique dans chaque pièce et sur la terrasse, pilotés depuis un téléphone ou une télécommande unique.",
      },
    ],
    approach: {
      title: "Un système audiovisuel se conçoit avec la pièce",
      intro:
        "Le meilleur matériel sonne mal dans une salle qui résonne, et une caméra bien choisie ne sert à rien si personne ne sait l'allumer. Notre approche part de l'espace et des utilisateurs.",
      points: [
        {
          title: "Acoustique et zonage",
          text: "Volume, matériaux, réverbération et bruit de fond conditionnent le choix et le placement des enceintes et des micros. Les espaces sont découpés en zones réglables séparément.",
        },
        {
          title: "Intégration",
          text: "Passages de câbles prévus dès l'étude, enceintes encastrées, écrans fixés sur des supports adaptés, équipements regroupés dans un meuble ou une baie ventilée.",
        },
        {
          title: "Commande unique",
          text: "Un bouton, une tablette ou une application : l'utilisateur lance sa réunion, sa musique ou son film sans connaître le système.",
        },
        {
          title: "Réglage sur place",
          text: "Niveaux, égalisation et délais réglés dans la pièce, avec les portes fermées et le mobilier en place, puis vérifiés à l'écoute.",
        },
        {
          title: "Prise en main",
          text: "La mise en service se termine par une démonstration avec les personnes qui utiliseront l'installation au quotidien.",
        },
      ],
    },
    deliverables: [
      "Synoptique du système et repérage des liaisons",
      "Réglages sauvegardés des processeurs et des amplificateurs",
      "Notice d'utilisation simple pour les utilisateurs",
      "Prise en main sur place",
    ],
    faq: [
      {
        q: "Une salle de réunion peut-elle fonctionner avec Teams, Zoom et Meet ?",
        a: "Oui. Selon vos usages, la salle est équipée pour une plateforme principale ou pour accueillir l'ordinateur de chaque participant, qui se connecte d'un câble ou sans fil. Le détail est sur notre page [salle de réunion et visioconférence](/audiovisuel/salle-de-reunion).",
      },
      {
        q: "Les câbles et les enceintes restent-ils visibles ?",
        a: "Le moins possible. Les passages de câbles sont prévus dès l'étude, et les enceintes peuvent être encastrées dans les plafonds ou les murs. En rénovation, des solutions apparentes discrètes existent.",
      },
      {
        q: "Peut-on diffuser une musique différente dans chaque zone ?",
        a: "Oui. Un amplificateur ou un processeur multizone permet de choisir la source et le volume de chaque zone, et de couper la musique partout pour une annonce.",
      },
      {
        q: "Intervenez-vous en construction et en rénovation ?",
        a: "Oui. En construction, nous préparons les réservations et les câbles avant les plafonds. En rénovation, l'étude cherche les cheminements qui évitent les saignées inutiles.",
      },
      {
        q: "Formez-vous les utilisateurs ?",
        a: "Oui. La mise en service se termine par une prise en main avec les personnes qui utiliseront l'installation, et une notice simple reste dans la salle.",
      },
    ],
    seo: {
      title: "Sonorisation et audiovisuel : salles, home cinéma",
      description:
        "Sonorisation d'ambiance et d'annonces, salles de réunion et visioconférence, affichage dynamique, home cinéma et multiroom, partout au Maroc.",
    },
  },
  {
    slug: "solaire",
    name: "Solaire",
    color: "#F0B062",
    keyword: "maroc panneau solaire",
    audience: "Professionnels et particuliers",
    title: "Solaire photovoltaïque : produire votre électricité sur votre toit.",
    intro:
      "Lyrtech dimensionne et installe des centrales photovoltaïques en autoconsommation pour les villas, les bâtiments tertiaires et les sites industriels : panneaux, onduleurs réseau ou hybrides, batteries de stockage et protections. L'étude part de votre consommation réelle, de la surface disponible et des ombrages, dans le cadre de la loi 82-21 sur l'autoproduction, dont le décret d'application a été publié en 2026.",
    summary: "Panneaux photovoltaïques, onduleurs, batteries et autoconsommation.",
    step: {
      title: "Le toit produit, le bâtiment consomme.",
      text: "Panneaux, onduleur et batterie dimensionnés sur votre consommation : une partie de l'électricité est produite sur place.",
      items: ["Panneaux photovoltaïques", "Onduleurs réseau et hybrides", "Batteries de stockage", "Suivi de la production"],
    },
    prestations: [
      {
        title: "Panneaux photovoltaïques",
        text: "Étude du toit, des orientations et des ombrages, calepinage, structure adaptée à la toiture et pose des modules.",
        href: "/solaire/panneaux-photovoltaiques",
      },
      {
        title: "Onduleurs et batteries",
        text: "Onduleur réseau, hybride ou autonome, batteries lithium et alimentation de secours des circuits prioritaires.",
        href: "/solaire/onduleur-et-batterie",
      },
      {
        title: "Étude de dimensionnement",
        text: "Analyse des factures et du profil de consommation, puissance crête, production estimée et part autoconsommée.",
        href: "/solaire/prix-installation-panneaux-solaires",
      },
      {
        title: "Protections et raccordement",
        text: "Protections côté continu et côté alternatif, parafoudres, mise à la terre et raccordement au tableau du bâtiment.",
        href: "/solaire/onduleur-et-batterie",
      },
      {
        title: "Suivi de la production",
        text: "Supervision de la production et de la consommation sur application, pour vérifier que l'installation produit ce qui était prévu.",
      },
    ],
    publics: [
      {
        title: "Particuliers et villas",
        text: "Réduire la facture d'électricité, alimenter la climatisation et la piscine en journée, garder la lumière et le réseau pendant une coupure avec une batterie.",
      },
      {
        title: "Entreprises et bâtiments tertiaires",
        text: "Bureaux, commerces, hôtels, cliniques : une consommation de journée qui coïncide avec la production solaire, sur des toitures terrasses souvent libres.",
      },
      {
        title: "Industriels",
        text: "Toitures d'ateliers et d'entrepôts, ombrières de parking : une production raccordée en basse tension au plus près des consommations.",
      },
    ],
    approach: {
      title: "Une installation solaire se dimensionne sur la consommation",
      intro:
        "Surdimensionner une centrale ne fait pas baisser la facture : l'électricité produite et non consommée n'est que partiellement valorisée. L'étude cherche la puissance qui couvre au mieux votre consommation de journée.",
      points: [
        {
          title: "Profil de consommation",
          text: "Factures sur une année, puissance souscrite, usages de jour et de nuit, projets à venir (climatisation, véhicule électrique, extension).",
        },
        {
          title: "Toiture et ombrages",
          text: "Surface utile, orientation, inclinaison, masques proches et lointains, état et nature de la toiture, accès pour l'entretien.",
        },
        {
          title: "Structure et fixation",
          text: "Toiture terrasse, toiture inclinée, bac acier ou ombrière : la structure est choisie pour l'exposition au vent et sans compromettre l'étanchéité.",
        },
        {
          title: "Électricité et sécurité",
          text: "Protections côté continu et alternatif, parafoudres, coupure d'urgence, mise à la terre des structures : la centrale s'intègre au tableau existant selon les règles de l'art.",
        },
        {
          title: "Cadre réglementaire",
          text: "Puissance, raccordement au réseau et part d'électricité injectée : le projet tient compte du régime prévu par la loi 82-21 et ses textes d'application.",
        },
      ],
    },
    deliverables: [
      "Note de dimensionnement : puissance, production estimée, part autoconsommée",
      "Plan de calepinage et schéma électrique de la centrale",
      "Procès-verbal de mise en service et réglages de l'onduleur",
      "Accès à l'application de suivi de la production",
    ],
    faq: [
      {
        q: "Comment dimensionnez-vous une installation solaire ?",
        a: "À partir de vos factures sur une année, de vos usages de jour et de nuit, de la surface et de l'orientation du toit. L'étude précise la puissance crête, le nombre de panneaux, l'onduleur et, si besoin, la capacité de stockage.",
      },
      {
        q: "Une batterie est-elle indispensable ?",
        a: "Non. Sans batterie, l'électricité produite est consommée en journée. La batterie sert à l'utiliser le soir ou à garder les circuits prioritaires alimentés pendant une coupure. Voir notre page [onduleur et batterie](/solaire/onduleur-et-batterie).",
      },
      {
        q: "Peut-on revendre l'électricité produite en trop ?",
        a: "Le cadre de l'autoproduction (loi 82-21, décret d'application et décisions de l'ANRE publiés en 2026) prévoit l'injection d'un excédent sur le réseau, plafonnée à 20 % de la production annuelle, et les conditions de rachat dépendent du niveau de tension du raccordement. C'est une raison de plus de dimensionner l'installation sur la consommation plutôt que sur la surface du toit.",
      },
      {
        q: "Combien coûte une installation solaire ?",
        a: "Le prix dépend de la puissance, du stockage, de la toiture et des équipements choisis. Notre [guide des prix d'installation solaire](/solaire/prix-installation-panneaux-solaires) détaille ce qui fait varier le budget et cite des fourchettes publiées dans la presse marocaine.",
      },
      {
        q: "La production solaire peut-elle être pilotée avec la domotique ?",
        a: "Oui. La domotique peut lancer certains usages (chauffe-eau, pompe de piscine, recharge) quand la production est disponible. Voir notre métier [domotique et GTB](/metiers/domotique).",
      },
    ],
    seo: {
      title: "Panneau solaire au Maroc : installation photovoltaïque",
      description:
        "Installation de panneaux solaires photovoltaïques au Maroc pour villas, entreprises et industriels : étude, onduleurs, batteries, autoconsommation.",
    },
  },
  {
    slug: "domotique",
    name: "Domotique",
    color: "#F0B062",
    keyword: "domotique maroc",
    audience: "Professionnels et particuliers",
    title: "Domotique et GTB : piloter l'éclairage, les volets, la climatisation et l'énergie.",
    intro:
      "Lyrtech installe la domotique des villas et des appartements, et la gestion technique (GTB) des bâtiments tertiaires : commande de l'éclairage, des volets et des stores, de la climatisation, scénarios, supervision et suivi des consommations, sur place comme à distance. Le système est câblé et programmé par la même équipe que l'électricité du bâtiment.",
    summary: "Maison connectée, KNX, gestion technique du bâtiment et énergie.",
    step: {
      title: "Le bâtiment suit vos habitudes.",
      text: "Éclairage, volets, climatisation et énergie pilotés depuis un interrupteur, un écran ou un téléphone, même à distance.",
      items: ["Domotique de villa", "GTB des bâtiments tertiaires", "Protocole KNX", "Scénarios et contrôle à distance"],
    },
    prestations: [
      {
        title: "Domotique de villa",
        text: "Éclairage, volets, climatisation, portail, arrosage et scénarios de vie, pilotés depuis des interrupteurs, un écran ou une application.",
        href: "/domotique/villa",
      },
      {
        title: "GTB des bâtiments tertiaires",
        text: "Supervision de la climatisation, de l'éclairage, des comptages et des alarmes techniques des bureaux, hôtels, commerces et établissements de santé.",
        href: "/domotique/gtb-batiments-tertiaires",
      },
      {
        title: "Installations KNX",
        text: "Le standard ouvert de la domotique filaire : bus, modules en tableau, programmation et documentation du projet.",
        href: "/domotique/knx",
      },
      {
        title: "Énergie et consommations",
        text: "Comptage par usage, délestage, pilotage selon la production solaire, alertes en cas de dérive.",
        href: "/domotique/gtb-batiments-tertiaires",
      },
      {
        title: "Budget et prix",
        text: "Ce qui fait varier le coût d'une installation domotique, du pilotage de quelques circuits à la maison entièrement automatisée.",
        href: "/domotique/prix-domotique",
      },
    ],
    publics: [
      {
        title: "Particuliers",
        text: "Confort, économies d'énergie et sécurité : la maison s'adapte au départ, au retour, à la nuit et aux absences.",
      },
      {
        title: "Promoteurs résidentiels",
        text: "Un pré-équipement domotique prévu dès les plans, qui valorise les logements sans compliquer le chantier.",
      },
      {
        title: "Entreprises, hôtels et établissements",
        text: "Une gestion technique qui réduit les consommations, signale les pannes et donne une vue d'ensemble du bâtiment.",
      },
    ],
    approach: {
      title: "Une domotique durable se décide au moment du câblage",
      intro:
        "Une domotique qui dépend d'une seule application, d'un seul fabricant ou d'une connexion internet vieillit mal. Nos choix visent une installation qui fonctionne localement, se documente et se reprend.",
      points: [
        {
          title: "Filaire ou radio",
          text: "En construction ou en rénovation lourde, le filaire (bus KNX notamment) reste la référence. En rénovation légère, des modules radio s'ajoutent derrière l'appareillage existant.",
        },
        {
          title: "Protocole ouvert",
          text: "Un standard interopérable comme KNX permet de mélanger les fabricants et de faire intervenir un autre intégrateur plus tard.",
        },
        {
          title: "Fonctionnement local",
          text: "Les interrupteurs, les scénarios et la sécurité fonctionnent même sans internet. L'accès à distance s'ajoute, il ne remplace pas.",
        },
        {
          title: "Tableau et câblage anticipés",
          text: "Un tableau dimensionné pour les modules, des câbles bus et des boîtes prévus au bon endroit dès le gros œuvre.",
        },
        {
          title: "Documentation et sauvegarde",
          text: "Plan des adresses, liste des fonctions et fichier de programmation remis à la fin du chantier.",
        },
      ],
    },
    deliverables: [
      "Liste des fonctions et des scénarios validée avant programmation",
      "Schémas du tableau et plan d'implantation des commandes",
      "Sauvegarde de la programmation remise au propriétaire",
      "Prise en main de l'application et des commandes",
    ],
    faq: [
      {
        q: "La domotique impose-t-elle de refaire l'électricité ?",
        a: "Pas toujours. En rénovation, des modules radio s'installent derrière les interrupteurs existants. Une domotique filaire complète se prévoit plutôt en construction ou en rénovation lourde. Nous le vérifions lors de la visite.",
      },
      {
        q: "Que se passe-t-il en cas de coupure internet ?",
        a: "Une installation bien conçue continue de fonctionner : interrupteurs, scénarios et programmations horaires sont exécutés localement. Seul l'accès à distance est suspendu.",
      },
      {
        q: "Quelle différence entre domotique et GTB ?",
        a: "La domotique désigne le pilotage d'un logement ; la GTB (gestion technique du bâtiment) supervise les équipements techniques d'un bâtiment tertiaire : climatisation, ventilation, éclairage, comptages, alarmes. Voir notre page [GTB](/domotique/gtb-batiments-tertiaires).",
      },
      {
        q: "Pourquoi choisir KNX ?",
        a: "Parce que c'est un standard ouvert, indépendant d'un fabricant, conçu pour durer dans le bâtiment. Notre page [domotique KNX](/domotique/knx) détaille son fonctionnement et ses limites.",
      },
      {
        q: "La domotique peut-elle piloter une installation solaire ?",
        a: "Elle peut lancer certains usages quand les panneaux produisent : chauffe-eau, pompe de piscine, recharge d'un véhicule. Voir notre métier [solaire photovoltaïque](/metiers/solaire).",
      },
      {
        q: "Combien coûte la domotique d'une maison ?",
        a: "Cela dépend du nombre de fonctions pilotées, de la technologie et du type de commande. Notre [guide des prix de la domotique](/domotique/prix-domotique) explique ce qui fait varier le budget.",
      },
    ],
    seo: {
      title: "Domotique au Maroc : maison connectée, KNX et GTB",
      description:
        "Domotique de villa, installations KNX et GTB des bâtiments tertiaires au Maroc : éclairage, volets, climatisation, scénarios et suivi de l'énergie.",
    },
  },
]);

/** Libellé des liens vers chaque page métier */
export const metierLinkLabel: Record<MetierSlug, string> = {
  "courant-fort": "Voir le courant fort",
  "courant-faible": "Voir le courant faible",
  audiovisuel: "Voir l'audiovisuel",
  solaire: "Voir le solaire",
  domotique: "Voir la domotique",
};

export function getMetier(slug: string) {
  return metiers.find((m) => m.slug === slug);
}

export const methode = withTypo([
  { title: "Visite et relevé", text: "Nous venons sur place, écoutons votre besoin, relevons l'existant et les contraintes du chantier." },
  { title: "Étude et devis", text: "Dimensionnement, choix du matériel, plans et devis détaillé poste par poste, avant tout engagement." },
  { title: "Exécution", text: "Pose, câblage et raccordement par nos équipes, coordonnés avec les autres corps d'état selon le planning convenu." },
  { title: "Essais et mise en service", text: "Mesures, essais, réglages, puis prise en main de l'installation avec vous." },
  { title: "Dossier et suivi", text: "Plans, schémas et documentations remis à la livraison ; nous restons joignables pour l'entretien et les évolutions." },
]);

export type BuildingKind = "villa" | "immeuble" | "tertiaire" | "industrie" | "commerce";

export const buildingLabel: Record<BuildingKind, string> = {
  villa: "Villa",
  immeuble: "Immeuble résidentiel",
  tertiaire: "Bâtiment tertiaire",
  industrie: "Site industriel",
  commerce: "Commerce",
};

export interface Project {
  slug: string;
  title: string;
  /** Ville ou région du chantier, si le client accepte de la publier */
  place: string;
  year: string;
  building: BuildingKind;
  metiers: MetierSlug[];
  /** Chiffres clés réels du chantier : puissance, nombre de points, surface, durée… */
  facts: { label: string; value: string }[];
  summary: string;
  /** Photos réelles du chantier, dans /public/realisations */
  image: string;
  imageAlt: string;
}

/**
 * Chantiers réels uniquement, publiés avec l'accord du client.
 * Tant que la liste est vide, la page Réalisations n'est pas publiée (404, hors sitemap, hors menu).
 * Une fiche utile précise : type de bâtiment, périmètre confié, puissance ou nombre de points, durée, photos.
 */
export const projects: Project[] = [];

export const engagements = withTypo([
  { title: "Un seul interlocuteur", text: "La même équipe étudie, installe et met en service l'électricité, les réseaux, l'audiovisuel, le solaire et la domotique." },
  { title: "Un devis détaillé avant travaux", text: "Matériel, dimensionnement, quantités et planning sont écrits poste par poste avant tout engagement." },
  { title: "Des essais consignés", text: "Chaque installation est mesurée, testée et réglée, puis prise en main en votre présence." },
  { title: "Un dossier à la livraison", text: "Plans, schémas et documentations vous sont remis pour l'entretien et les évolutions futures." },
]);

export const nav: { href: string; label: string }[] = [
  ...(projects.length > 0 ? [{ href: "/realisations", label: "Réalisations" }] : []),
  { href: "/guides", label: "Guides" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];
