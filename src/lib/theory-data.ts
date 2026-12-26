import { THEORY_VIDEO_URL } from "./theory-video";

/** Même récit pour la modale et les versions texte. */
export interface FAQItem {
  question: string;
  answer: string;
}

export interface TheorySource {
  label: string;
  url: string;
}

export interface TheoryPoint {
  id: string;
  icon: string;
  title: string;
  summary: string;
  sources?: readonly TheorySource[];
}

export interface TheoryGroup {
  id: string;
  title: string;
  sections: readonly TheoryPoint[];
}

export const THEORY_REFERENCES = {
  video: { label: "La vidéo complète", url: THEORY_VIDEO_URL },
  threads: { label: "Les fils sur X", url: "https://x.com/FoudubusTV_/status/2088930077761315057" },
  mechanism: { label: "Le fonctionnement de la théorie", url: "https://x.com/FoudubusTV_/status/2099136445512335403" },
  nika: { label: "Luffy, Joy Boy et Nika", url: "https://x.com/FoudubusTV_/status/2088338383332311085" },
  ohara: { label: "La volonté d’Ohara", url: "https://x.com/FoudubusTV_/status/2087927875521429909" },
  prescience: { label: "La communication entre époques", url: "https://x.com/FoudubusTV_/status/2077434523428548915" },
  roger: { label: "L’ambiguïté autour de Roger", url: "https://x.com/FoudubusTV_/status/2078143309671743663" },
  mural: { label: "La fresque du Harley", url: "https://x.com/FoudubusTV_/status/2091193422019232206" },
  swordAndShield: { label: "La piste de l’épée et du bouclier · spoilers", url: "https://x.com/FoudubusTV_/status/2115801685972967828" },
} satisfies Record<string, TheorySource>;

export const CENTRAL_THESIS = {
  title: "Le Siècle Oublié est le Présent",
  subtitle: "Et si les légendes du passé racontaient l’aventure que Luffy et ses compagnons sont en train de vivre ?",
  overview:
    "À la fin de leur aventure, les Mugiwara feraient graver leur histoire sur les Ponéglyphes, puis les enverraient dans le passé. Ces messages permettraient aux peuples de préparer pendant des siècles les conditions de leur victoire. Les héros découvriraient ainsi des légendes dont ils sont eux-mêmes à l’origine.",
  context:
    "Le passé du monde resterait réel : ce seraient les événements attribués au Siècle Oublié qui appartiendraient au présent et à l’avenir.",
};

export const THEORY_FOUNDATIONS = [
  {
    title: "Pourquoi envoyer ces messages ?",
    text: "La victoire serait possible grâce aux peuples préparés par les Ponéglyphes. Après la bataille, les héros enverraient donc les messages qui ont permis cette préparation.",
  },
  {
    title: "Une seule histoire",
    text: "Le futur compléterait le passé déjà connu. Le monde ne recommencerait pas : après l’envoi des pierres, la vie continuerait et chacun n’aurait vécu qu’une seule aventure.",
  },
  {
    title: "Des héros libres de leurs choix",
    text: "Luffy agirait pour ses amis et ses convictions. Les légendes raconteraient ensuite ses choix : ce serait lui qui ferait naître Joy Boy en accomplissant sa propre aventure.",
  },
] as const;

export const THEORY_GROUPS: readonly TheoryGroup[] = [
  {
    id: "heros-et-legendes",
    title: "Les héros derrière les légendes",
    sections: [
      {
        id: "joy-boy", icon: "👑",
        title: "Luffy deviendrait Joy Boy",
        summary: "Joy Boy serait le nom donné par les peuples à Luffy, leur libérateur. Sa victoire sur Kaido en amorcerait la reconnaissance ; la libération du monde achèverait sa légende. Luffy serait ainsi à l’origine du héros que tous attendent.",
      },
      {
        id: "nika", icon: "☀️",
        title: "Nika, Joy Boy et Luffy : une même personne",
        summary: "Luffy serait son nom personnel, Joy Boy son nom légendaire et Nika son nom divin pour les croyants. La foi de Kuma jouerait un rôle concret : en protégeant les Mugiwara, il permettrait au libérateur espéré d’accomplir son parcours.",
        sources: [THEORY_REFERENCES.nika],
      },
      {
        id: "vivi-lili", icon: "🌺",
        title: "Vivi signerait les lettres de « Lili »",
        summary: "Vivi ne serait pas la reine disparue Lili : Lili serait en réalité sa fille (avec Law), projetée par accident 800 ans dans le passé devant la porte temporelle. Une fois la boucle comprise, c’est Vivi qui rédigerait les fameuses lettres et les signerait « Lili » en hommage à sa fille disparue, avant de les envoyer dans le passé pour guider les générations suivantes et protéger le secret du D.",
      },
      {
        id: "zoro-ryuma", icon: "⚔️",
        title: "Zoro serait Ryuma",
        summary: "Zoro serait Ryuma, le sabreur dont la légende inspirait Kuina. Son dragon serait Kaido, blessé au-dessus de la capitale des Fleurs. Après son rêve accompli, Zoro pourrait confier ses sabres à Tashigi, reprendre Shusui et être envoyé dans le passé, expliquant la dépouille de Ryuma.",
      },
      {
        id: "sanji-sora", icon: "🔥",
        title: "Sanji serait Sora, le guerrier des mers",
        summary: "Le héros de la bande dessinée capable de marcher sur l’eau avec un robot géant raconterait le combat de Sanji et de Franky contre le Germa 66. En détruisant sa Raid Suit pour préserver l’humanité léguée par sa mère Sora, Sanji en incarnerait le véritable nom. La Marine aurait ensuite récupéré ce récit venu du présent en le transformant en propagande.",
      },
      {
        id: "teach-davy-jones", icon: "🏴‍☠️",
        title: "Teach deviendrait Davy D. Jones",
        summary: "Le survivant du clan Davy accomplirait la promesse de sa lignée en renversant Imu et en prenant le Trône Vacant. Imu aurait confondu son père Xebec avec lui. Teach deviendrait ainsi le roi du monde annoncé par la légende.",
      },
      {
        id: "doflamingo", icon: "🦩",
        title: "Le roi Donquixote serait Doflamingo",
        summary: "Le récit de l’ancien tyran raconterait le règne de Doflamingo : des Tontattas exploités en secret, des humains profitant de leur travail, puis un roi Riku rétablissant la paix. L’histoire de Dressrosa serait devenue celle de son passé supposé.",
      },
      {
        id: "loki-nidhogg", icon: "🐉",
        title: "Loki deviendrait Dozan",
        summary: "Loki serait à l’origine de la légende de Dozan, le dieu de la guerre des géants, et deviendrait le chef de la Galley-La.",
      },
    ],
  },
  {
    id: "transmettre-histoire",
    title: "Ceux qui transmettraient l’histoire",
    sections: [
      {
        id: "robin-poneglyphes", icon: "📜",
        title: "Robin écrirait le Rio Ponéglyphe",
        summary: "Robin composerait le récit et son écriture, Momonosuke graverait les pierres grâce au savoir transmis par Sukiyaki, puis Vivi les disperserait. Robin découvrirait qu’elle étudie sa propre œuvre : une mémoire destinée à préparer les peuples et à résister à l’effacement.",
      },
      {
        id: "usopp-harley", icon: "📖",
        title: "Usopp écrirait le Harley",
        summary: "Usopp raconterait l’aventure de son capitaine sous la forme d’une légende transmise aux géants. Il pourrait aussi être Louis Arnot, l’auteur d’aventures extraordinaires. En inspirant leur peuple et le culte de Nika, il accomplirait son rêve de grand guerrier des mers.",
      },
      {
        id: "fresque-harley", icon: "🎨",
        title: "La fresque serait l’histoire illustrée qui est en train de se passer",
        summary: "Les géants, peut-être des enfants, auraient illustré les textes reçus du futur avec leurs propres codes. Cela expliquerait les ressemblances avec les héros actuels et certaines différences. L’épée et le bouclier pourraient même évoquer Zoro et Sanji.",
        sources: [THEORY_REFERENCES.mural, THEORY_REFERENCES.swordAndShield],
      },
      {
        id: "volonte-ohara", icon: "🌳",
        title: "Robin achèverait la volonté d’Ohara",
        summary: "Clover, Olvia et Vegapunk auraient entretenu la recherche de vérité jusqu’à la génération de Luffy. En écrivant les Ponéglyphes, Robin achèverait cette transmission tout en participant à son origine. Cette transmission pourrait aussi éclairer la volonté du D.",
        sources: [THEORY_REFERENCES.ohara],
      },
    ],
  },
  {
    id: "technologies-du-futur",
    title: "Des inventions prises pour des vestiges",
    sections: [
      {
        id: "ancien-royaume", icon: "🏙️",
        title: "L’Ancien Royaume appartiendrait à l’avenir",
        summary: "La civilisation décrite comme ancienne serait en réalité le monde à venir. Son avance technologique viendrait notamment de Vegapunk : robots, énergie et matériaux seraient des inventions futures prises pour les vestiges d’un passé oublié.",
      },
      {
        id: "emeth", icon: "🤖",
        title: "Emeth serait le dernier Battle Franky",
        summary: "Franky et les satellites de Vegapunk construiraient Emeth, le Battle Franky 39, alimenté par leurs recherches sur l’énergie. Un nœud inspiré de ceux d’Haredas conserverait le Haki futur de Luffy. Envoyé à une époque située deux siècles avant le présent, le robot sauverait ensuite ses créateurs sur Egghead.",
      },
      {
        id: "chapeau-geant", icon: "👒",
        title: "Le chapeau géant serait celui d’Emeth",
        summary: "Luffy et Usopp offriraient ce chapeau à Emeth pour symboliser leur amitié, comme Ace avec Oars Jr. Le robot le perdrait lors de son arrivée à Mary Geoise dans le passé. Imu le conserverait comme une trace du libérateur attendu.",
      },
    ],
  },
  {
    id: "imu-et-avenir",
    title: "Imu face à l’avenir",
    sections: [
      {
        id: "imu", icon: "👁️",
        title: "Imu chercherait à empêcher le futur",
        summary: "Amnésique après avoir été projetée 800 ans dans le passé, Lili prendrait l’identité de Saint Imu Nerona en découvrant dans des fragments de Ponéglyphes que le monde va être détruit par Joy Boy et gouverné par Davy Jones. Ne connaissant pas l’année exacte où les 800 ans s’achèvent, elle frapperait une génération trop tôt à cinq reprises : Xebec pris pour Davy Jones (Teach), Roger pris pour Joy Boy (Luffy), Harald pris pour Dozan (Loki), Titi (sa propre grand-mère) prise pour Vivi, et Kuina prise pour Ryuma (Zoro). En opprimant le monde pour empêcher sa chute, Imu créerait précisément le monde que Luffy devra libérer.",
      },
      {
        id: "prescience", icon: "🔮",
        title: "Des époques pourraient communiquer",
        summary: "La prescience, illustrée par Shirley, pourrait permettre de recevoir des informations d’une autre époque, voire d’échanger avec elle. Cette piste prolongerait l’explication des connaissances d’Imu et de la découverte de Roger. Le fonctionnement d’une telle communication reste inconnu.",
        sources: [THEORY_REFERENCES.prescience],
      },
      {
        id: "roger-joy-boy", icon: "🧩",
        title: "Roger aurait pu être pris pour Joy Boy",
        summary: "Avec son chapeau, son rêve et son parcours, Roger aurait pu sembler être le libérateur attendu par Imu. Certaines évocations de Joy Boy pourraient alors renvoyer à cette erreur d’identification.",
        sources: [THEORY_REFERENCES.roger],
      },
    ],
  },
  {
    id: "peuples-et-guerre",
    title: "Un monde préparé à la même guerre",
    sections: [
      {
        id: "peuples", icon: "🤝",
        title: "Chaque peuple aurait sa mission",
        summary: "Les hommes-poissons protégeraient Noah, Wano préparerait son ouverture et les Minks guideraient Zunesha. Les Shandiens garderaient leur cloche d’or, Alabasta les pierres, les Boucaniers et les géants l’espoir de Nika. Chaque peuple préparerait ainsi le jour du serment : la guerre libératrice.",
        sources: [THEORY_REFERENCES.mechanism],
      },
      {
        id: "poseidon", icon: "🧜‍♀️",
        title: "Poséidon serait Shirahoshi",
        summary: "La promesse de Joy Boy serait celle de Luffy à Shirahoshi : l’emmener à la surface. Le message envoyé dans le passé demanderait de construire et protéger Noah. L’arche et les Rois des Mers permettraient alors de sauver les habitants lors du bouleversement du monde.",
      },
      {
        id: "galley-la", icon: "🔨",
        title: "L’équipage de Loki ferait partie de la Galley-La",
        summary: "Les géants congelés de Punk Hazard formeraient l’équipage de Loki. Une fois libérés, ils feraient partie de la Galley-La aux côtés des charpentiers de Water 7 pour bâtir les Armes Antiques dans le futur. La brigade légendaire serait ainsi une autre histoire venue du futur.",
      },
      {
        id: "pluton", icon: "🚢",
        title: "Pluton serait un navire bâti dans le futur",
        summary: "Pluton serait un navire de guerre construit dans le futur par les charpentiers de Water 7 et la Galley-La, puis envoyé dans le passé jusqu’à Wano.",
      },
      {
        id: "vingt-rois", icon: "♟️",
        title: "Les familles du pouvoir formeraient les Vingt Rois",
        summary: "Les familles du Gorosei et des Chevaliers Divins constitueraient la coalition décrite face à Joy Boy. Leurs représentants pourraient reprendre des royaumes et leurs armées pour affronter Luffy. Ce scénario relierait les familles fondatrices à la guerre encore à venir.",
      },
      {
        id: "deluge", icon: "🌊",
        title: "Le Déluge accompagnerait la guerre finale",
        summary: "L’usage des armes ferait monter les eaux de 200 mètres et transformerait le monde. Noah, les ponts géants et l’alliance des peuples prendraient leur sens dans cette catastrophe à venir. La guerre attribuée au passé serait celle que les héros s’apprêtent à vivre.",
      },
      {
        id: "zunesha", icon: "🐘",
        title: "Zunesha se souviendrait du futur",
        summary: "Comme Emeth, Zunesha pourrait avoir connu Luffy avant d’être envoyé dans le passé. Son attente du retour de Joy Boy prendrait alors un autre sens. La cause de sa condamnation et les circonstances de ce déplacement restent à expliquer.",
      },
    ],
  },
  {
    id: "laugh-tale-et-one-piece",
    title: "Laugh Tale et l’accomplissement des rêves",
    sections: [
      {
        id: "laugh-tale", icon: "🧭",
        title: "Laugh Tale abriterait un trésor envoyé du futur",
        summary: "Roger ne découvrirait pas un passé oublié sur la dernière île, mais le One Piece envoyé dans le passé à -25 ans par les Mugiwaras du futur, juste avant son arrivée. En comprenant toute l’histoire, Roger éclaterait de rire et baptiserait l’île « Laugh Tale » : il réalise qu’il est arrivé trop tôt face à des événements qui n’ont pas encore eu lieu, alors que Poséidon n’est même pas encore née.",
      },
      {
        id: "all-blue", icon: "🐟",
        title: "Sanji participerait à la création d’All Blue",
        summary: "La disparition de Red Line réunirait les quatre mers et réaliserait le rêve de Sanji. Luffy deviendrait le premier pirate à naviguer sur cette mer nouvelle : le pirate originel des légendes serait donc celui que nous suivons depuis le début.",
      },
      {
        id: "one-piece", icon: "📚",
        title: "Luffy serait à l’origine du One Piece",
        summary: "Le trésor découvert par Roger rassemblerait les souvenirs personnels des Mugiwaras (peinture de Luffy, trésors de Nami, technologie de Franky, remèdes de Chopper, enregistrement de Binks no Sake par Brook...), envoyés sur Laugh Tale à -25 ans juste avant l’arrivée de Roger pour ne pas s’abîmer sur huit siècles. Les héros se laisseraient ainsi un cadeau à eux-mêmes à travers le temps.",
      },
    ],
  },
];

export const THEORY_FAQ: FAQItem[] = [
  {
    question: "D’où vient ce site et qui sont les Fous du Bus ?",
    answer: "Un projet de fans créé pour le fun autour de la théorie du Mont Corvo. Les Fous du Bus sont ceux qui montent à bord pour la découvrir, la défendre ou simplement suivre l’aventure.",
  },
  {
    question: "Quel est le but du site ?",
    answer: "Donner vie à la théorie dans un bus interactif : choisir son avatar, rejoindre les passagers et regarder la vidéo à bord. Le résumé présente les liens essentiels ; la vidéo permet d’approfondir chaque idée.",
  },
  {
    question: "Quelle est l’idée centrale ?",
    answer: "Les récits du Siècle Oublié décriraient l’aventure actuelle de Luffy. Écrits à la fin de cette aventure puis envoyés dans le passé, les Ponéglyphes prépareraient les peuples à la victoire dont ils racontent l’histoire.",
  },
  {
    question: "Pourquoi envoyer les Ponéglyphes après avoir gagné ?",
    answer: "Parce que cette victoire aurait été possible grâce aux préparatifs déclenchés par ces messages. En les envoyant après la bataille, les héros accompliraient l’action qui a permis aux peuples de les attendre et de les aider.",
  },
  {
    question: "Est-ce que l’histoire recommence en boucle ?",
    answer: "Dans cette lecture, il n’y aurait qu’une seule chronologie. Les messages auraient toujours fait partie du passé connu. Leur envoi ne remettrait pas le monde à zéro : la vie continuerait ensuite dans le futur.",
  },
  {
    question: "Les personnages restent-ils libres ?",
    answer: "Les légendes ne sont que le récit des choix des héros. Luffy ne chercherait pas à suivre un texte ancien : il agirait selon ses convictions, puis son aventure serait racontée.",
  },
  {
    question: "Joy Boy aurait-il d’abord perdu la guerre ?",
    answer: "Il n’y aurait jamais eu une première aventure où Luffy aurait perdu. Le récit d’un échec et d’un retour attendu servirait simplement à entretenir l’espoir et à préparer les peuples.",
  },
  {
    question: "Pourquoi Roger serait-il arrivé trop tôt ?",
    answer: "Sur Laugh Tale, Roger n’a pas découvert un passé oublié mais l’avenir : une histoire qui ne s’était pas encore produite. Comme l’ère de Luffy et des Armes Antiques n’avait pas encore commencé, il ne pouvait qu’en rire et attendre que la bonne génération prenne le relais.",
  },
  {
    question: "Comment expliquer la résistance des Ponéglyphes ?",
    answer: "Un alliage futur associerait les recherches de Vegapunk au savoir des Kozuki. Les pierres pourraient aussi être détruites ultérieurement : leur résistance connue ne fixe donc pas leur destin final.",
  },
  {
    question: "Pourquoi Emeth reconnaîtrait-il Luffy sans être reconnu ?",
    answer: "Emeth se souviendrait d’un Luffy rencontré plus tard dans l’aventure. Le Luffy actuel, lui, n’aurait pas encore vécu cette rencontre ni développé le Haki conservé dans le nœud. Ils seraient à deux moments différents de leur relation.",
  },
  {
    question: "Comment Teach serait-il lié à Davy D. Jones ?",
    answer: "Teach serait la figure dont sa famille transmet la légende. En accomplissant sa promesse et son ambition de devenir roi du monde, il deviendrait Davy D. Jones. Imu aurait pu prendre son père Xebec pour le personnage attendu.",
  },
  {
    question: "Que serait le One Piece ?",
    answer: "Ce serait le trésor rassemblé par les Mugiwaras à la fin de leur aventure (leurs souvenirs personnels et le récit de leur épopée), envoyé sur Laugh Tale à -25 ans juste avant l’arrivée de Roger. Luffy et son équipage seraient ainsi à l’origine de leur propre trésor.",
  },
];
