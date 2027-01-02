import type { Locale } from "@/lib/i18n-shared";

export interface EventTranslation {
  title: string;
  text: string;
  date?: string;
}

export interface ReturnTranslation {
  name: string;
  label?: string;
  companions?: Record<string, string>;
  consequences?: Record<string, string>;
}

export const CHRONOLOGIE_UI = {
  fr: {
    pageTitle: "Frise chronologique de One Piece : La Théorie des Fous du Bus",
    heading: "Frise chronologique de One Piece",
    subtitle: "Selon la théorie des fous du bus (Mont Corvo)",
    disclaimer: "Version modifiée de la théorie des Fous du Bus pour combler les trous de la théorie.",
    adaptedBadge: "Ajout à la théorie",
    adaptedLegendTitle: "Ajout à la théorie",
    adaptedLegendDesc: "Éléments ajoutés pour combler les trous actuels de la théorie des Fous du Bus",
    adaptedLegendAria: "Mettre en surbrillance les cartes ajoutées à la théorie",
    videoLabel: "Regarder sur YouTube : La théorie One Piece qui explique tout (Théorie des Fous du Bus)",
    videoTitleAttr: "Regarder la vidéo sur YouTube",
    videoCaption: "La théorie en vidéo",
    backLabel: "Le Bus",
    backAria: "Retourner au bus des Fous du Bus",
    langAria: "Langue du site",
    worldAria: "Explorer la chronologie en 3D",
    navAria: "Vue en 3D",
    resetAria: "Revenir à la vue d’ensemble",
    resetTitle: "Recentrer",
    fullscreenEnter: "Plein écran",
    fullscreenExit: "Quitter le plein écran",
    dialogAria: "Détail de l’événement",
    prevEvent: "Événement précédent",
    nextEvent: "Événement suivant",
    close: "Fermer",
    collapseAria: "Réduire la fiche",
    collapseTitle: "Réduire",
    expandPrefix: "Agrandir",
    travellersAria: "Voyagent ensemble",
    imuErrorLabel: "L’erreur d’Imu",
    worldDialogAria: "Explication des mondes du Harley",
    worldTabsAria: "Les trois mondes du Harley",
    worldExplanationPrefix: "Explication",
    worldStagePrefix: "Explication du",
    worldStageSuffix: "du Harley",
    worldVideoCaption: "Explication en vidéo",
    worldVideoAriaPrefix: "Regarder sur YouTube : Explication du",
    giantsBanner: "LES GÉANTS DOMINENT LES MERS",
    harleyHeading: "LE HARLEY",
    portalHeading: "PORTE TEMPORELLE",
    zoroPortalHeading: "PORTE TEMPORELLE",
    returnsBanner: "RETOURS DANS LE PASSÉ",
    worldTitles: {
      premier_monde: { shortTitle: "1ER MONDE", title: "Premier Monde" },
      deuxieme_monde: { shortTitle: "2E MONDE", title: "Deuxième Monde" },
      troisieme_monde: { shortTitle: "3E MONDE", title: "Troisième Monde" },
    },
  },
  en: {
    pageTitle: "One Piece Timeline: The Bus Fools Theory",
    heading: "One Piece Timeline",
    subtitle: "Based on the Bus Fools Theory (Mont Corvo)",
    disclaimer: "Modified version of the Bus Fools Theory to fill in the gaps of the theory.",
    adaptedBadge: "Theory addition",
    adaptedLegendTitle: "Theory addition",
    adaptedLegendDesc: "Elements added to fill the current gaps in the Bus Fools Theory",
    adaptedLegendAria: "Highlight cards added to the theory",
    videoLabel: "Watch on YouTube: The One Piece Theory That Explains Everything (Bus Fools Theory)",
    videoTitleAttr: "Watch the video on YouTube",
    videoCaption: "The theory video",
    backLabel: "The Bus",
    backAria: "Back to the Bus Fools 3D Bus",
    langAria: "Site language",
    worldAria: "Explore the timeline in 3D",
    navAria: "3D view controls",
    resetAria: "Reset to overview",
    resetTitle: "Recenter",
    fullscreenEnter: "Fullscreen",
    fullscreenExit: "Exit fullscreen",
    dialogAria: "Event details",
    prevEvent: "Previous event",
    nextEvent: "Next event",
    close: "Close",
    collapseAria: "Collapse card",
    collapseTitle: "Collapse",
    expandPrefix: "Expand",
    travellersAria: "Travel together",
    imuErrorLabel: "Imu’s Mistake",
    worldDialogAria: "Explanation of the Harley Worlds",
    worldTabsAria: "The Three Worlds of the Harley",
    worldExplanationPrefix: "Explanation",
    worldStagePrefix: "Explanation of the",
    worldStageSuffix: "of the Harley",
    worldVideoCaption: "Video explanation",
    worldVideoAriaPrefix: "Watch on YouTube: Explanation of the",
    giantsBanner: "GIANTS RULE THE SEAS",
    harleyHeading: "THE HARLEY",
    portalHeading: "TIME PORTAL",
    zoroPortalHeading: "TIME PORTAL",
    returnsBanner: "RETURNS TO THE PAST",
    worldTitles: {
      premier_monde: { shortTitle: "1ST WORLD", title: "First World" },
      deuxieme_monde: { shortTitle: "2ND WORLD", title: "Second World" },
      troisieme_monde: { shortTitle: "3RD WORLD", title: "Third World" },
    },
  },
} as const;

export function getChronologieUi(locale: Locale) {
  return CHRONOLOGIE_UI[locale];
}

export const PERIOD_LABELS_EN: Record<string, string> = {
  past: "Past",
  present: "Present",
  future: "Future",
};

export const PORTAL_LABELS_EN: Record<string, string> = {
  "Porte temporelle · 1er temps": "1 · Lili’s Departure",
  "Porte temporelle · 2e temps": "2 · Dispatch 1",
  "Porte temporelle · 3e temps": "3 · Dispatch 2",
};

export const STAGE_DATES_EN: Record<string, string> = {
  "Peu après -800 ans": "Shortly after -800 yrs",
  "Entre -800 et -750 ans": "Between -800 and -750 yrs",
  "Water 7": "Water 7",
  "Thriller Bark": "Thriller Bark",
  "Egghead": "Egghead",
  "Elbaf": "Elbaph",
  "Grande guerre": "Final War",
  "Chute de Teach": "Fall of Teach",
  "Laugh Tale : Découverte du One Piece": "Laugh Tale : Discovery of the One Piece",
  "Après Laugh Tale": "After Laugh Tale",
  "Naissance de Lili": "Birth of Lili",
  "Sacrifice de Law": "Law’s Sacrifice",
  "Porte temporelle · 1er temps": "Time Portal · Phase 1",
  "Porte temporelle · 2e temps": "Time Portal · Phase 2",
  "Porte temporelle · 3e temps": "Time Portal · Phase 3",
  "Après le portail": "After the Portal",
  "Banquet final": "Final Banquet",
  "Vie de pirate": "Pirate Life",
  "Naissance de Luffy": "Birth of Luffy",
  "-5000 ans": "-5000 yrs",
  "-4000 ans": "-4000 yrs",
  "Vers -3000 ans": "Around -3000 yrs",
  "-1100 ans": "-1100 yrs",
  "Vers -1000 ans": "Around -1000 yrs",
  "-1000 à -830 ans": "-1000 to -830 yrs",
  "Entre -1000 et -800 ans": "Between -1000 and -800 yrs",
  "Avant -800 ans": "Before -800 yrs",
  "-800 ans": "-800 yrs",
  "Vers -750 ans": "Around -750 yrs",
  "Vers -700 ans": "Around -700 yrs",
  "-400 ans": "-400 yrs",
  "-200 ans": "-200 yrs",
  "-100 à -60 ans": "-100 to -60 yrs",
  "God Valley · -38 ans": "God Valley · -38 yrs",
  "-25 ans": "-25 yrs",
  "Exécution de Roger · -24 ans": "Roger’s Execution · -24 yrs",
  "-15 ans": "-15 yrs",
  "-11 ans": "-11 yrs",
};

export const RULER_LABELS_EN: Record<string, string> = {
  "-5000 ans": "-5000 yrs",
  "-1000 ans": "-1000 yrs",
  "-1000 à -800": "-1000 to -800",
  "Avant -800": "Before -800",
  "-800 ans": "-800 yrs",
  "≈ -700 ans": "≈ -700 yrs",
  "-400 ans": "-400 yrs",
  "-200 ans": "-200 yrs",
  "-100 à -60 ans": "-100 to -60 yrs",
  "Naissance de Luffy": "Birth of Luffy",
  "Départ de Luffy": "Luffy Sets Sail",
  "Elbaf": "Elbaph",
  "Peu après -800": "Shortly after -800",
  "-800 à -750": "-800 to -750",
  "Ellipse": "Timeskip",
  "Rêverie": "Reverie",
  "Guerre finale": "Final War",
  "Créations": "Creations",
  "Retrouvailles": "Reunion",
  "Banquet final": "Final Banquet",
  "Vie de pirate": "Pirate Life",
  "Chute de Teach": "Fall of Teach",
  "Naissance de Lili": "Birth of Lili",
  "Sacrifice de Law": "Law’s Sacrifice",
  "Laugh Tale\nDécouverte du One Piece": "Laugh Tale\nDiscovery of the One Piece",
};

export const RETURNS_EN: Record<string, ReturnTranslation> = {
  depart_zunesha: { name: "Zunesha" },
  depart_loki: {
    name: "Loki",
    label: "Loki · Ragnir · Nidhogg Fruit · Pluton Blueprints",
    companions: {
      depart_ragnir: "Ragnir",
      depart_nidhogg: "Nidhogg Fruit",
      depart_plans_pluton: "Pluton Blueprints",
    },
  },
  depart_toki: { name: "Time-Time Fruit", label: "The Time-Time Fruit" },
  depart_lili: {
    name: "Lili",
  },
  depart_poneglyphes: {
    name: "Poneglyphs",
    label: "The Poneglyphs · The D. · The Legends",
    companions: { depart_symbole_d: "The D.", depart_legendes: "The Legends" },
  },
  depart_lettres: { name: "Lili’s Letters" },
  depart_harley: { name: "The Harley", label: "The Harley" },
  depart_ryuma: {
    name: "Zoro (Ryuma)",
    label: "Zoro (Ryuma)",
    consequences: { wano_imprenable: "Wano Country" },
  },
  depart_emeth: {
    name: "Emeth",
    label: "Emeth, the Giant Hat & the Haki Knot",
    companions: { depart_chapeau: "Giant Hat", depart_haki: "Haki Knot" },
  },
  depart_noah: { name: "Ark Noah" },
  depart_chapeau_paille: { name: "The Straw Hat" },
  depart_fdd: {
    name: "Devil Fruits",
    label: "Devil Fruits & Their Encyclopedia",
    companions: { depart_encyclopedie: "Encyclopedia" },
  },
  depart_one_piece_depot: {
    name: "The One Piece",
    label: "The One Piece",
    consequences: { laugh_tale_roger: "Roger at Laugh Tale" },
  },
  depart_livre_all_blue: { name: "All Blue Book" },
  depart_brag_men: {
    name: "Brag Men",
    label: "Brag Men · Sora & Law",
    companions: { depart_sora_recit: "Sora", depart_legende_ope_ope: "Law" },
  },
};

export const EVENTS_EN: Record<string, EventTranslation> = {
  arbre_ohara: {
    title: "The Tree of Knowledge",
    text: "The Tree of Knowledge is planted on Ohara. This event belongs to the world's true ancient past, long before the 800-year time loop. Millennia later, it houses the world's greatest library, a Poneglyph hidden in its basement, and Professor Clover's research, allowing Nico Robin to learn the ancient script that she herself will write in the future.",
  },
  palais_alubarna: {
    title: "Alubarna Palace",
    text: "Alubarna Palace is built in Alabasta. Once again, this is a true historical monument predating the time loop, laying the foundations of the kingdom at the heart of Vivi and Lili's story.",
  },
  exode_lune: {
    title: "The Moon Peoples",
    text: "In the distant past, the ancestors of the three winged races (Shandians, Skypieans, and Birkans) live on the Moon in the underground city of Birka. Running out of resources, they descend to the Blue Planet by balloon and leave their winged automata behind.",
  },
  shandora: {
    title: "The Golden City of Shandora",
    text: "Once settled on the Blue Sea in Jaya, the Shandians build the prosperous Golden City of Shandora. Three centuries later, they become the guardians of Shandora's Poneglyph (the one revealing the existence of Poseidon) sent back from the future.",
  },
  zunesha: {
    title: "Arrival of Zunesha",
    text: "Arriving 1,000 years in the past alongside Loki, the young Zunesha begins its thousand-year wandering across the seas. Following the choice it made alone regarding Lili in the future, it carries out the mission agreed upon with Luffy: walking for centuries, welcoming and protecting the tribe of Zou and its Road Poneglyph, and never deciding alone again until Momonosuke's command.",
  },
  loki_retour: {
    title: "Arrival of Loki",
    text: "Departing from the future with his own power already inside him, Loki arrives 1,000 years in the past with the new Ragnir hammer, a new Nidhogg fruit created in the future, the blueprints of Pluton, Toki's fruit, and the name and emblem of Iceburg's Galley-La. Upon arrival, he hides this new Nidhogg fruit at Aurust Castle on Elbaph where it becomes the national treasure, and under the name Dozan he lays the foundations of his own War God legend.",
  },
  ragnir_retour: {
    title: "Ragnir",
    text: "Forged anew in the future after the old hammer was destroyed in the Final War and fused with the Ratatoskr fruit by Vegapunk, the new Ragnir arrives 1,000 years in the past with Loki. Faithful weapon of the War God Dozan, it lets Loki freeze his crew to save them from Uranus, then returns to secretly watch over the new Nidhogg fruit that Loki had hidden at Aurust Castle on Elbaph for over seven centuries.",
  },
  nidhogg_fruit: {
    title: "The Nidhogg Fruit",
    text: "Created in the future by Vegapunk like all the other Devil Fruits, this new Nidhogg fruit arrives 1,000 years in the past with Loki (who already bears his own power). Upon arrival, Loki hides it at Aurust Castle on Elbaph, where it becomes the national treasure guarded for over seven centuries until young Loki eats it.",
  },
  plans_pluton: {
    title: "The Blueprints of Pluton",
    text: "Drawn in the future by Franky and Iceburg, the blueprints of the battleship Pluton arrive 1,000 years in the past in Loki's hands. They guide the construction of Pluton directly in the past at Water 7 with the crew he will recruit, before the blueprints and the Galley-La name are handed down across generations of shipwrights.",
  },
  toki_fruit: {
    title: "Toki’s Devil Fruit",
    text: "Carried to -1000 years by Loki, the Toki Toki no Mi is safely entrusted to the Amatsuki clan in Wano at the same time Loki and his crew hide Pluton there (before the borders close), before ending up in the hands of Kozuki Toki. Born around -830 years, she eats the fruit young and makes several leaps into the future, which explains why she knows nothing of Imu, Joy Boy, or the Void Century.",
  },
  creation_galley_la: {
    title: "Creation of Loki’s Crew (Galley-La)",
    text: "In the past, Loki (under the name Dozan) recruits an army of giants and Ancient Giants of that era to found his crew: the Great Hammer Brigade, Galley-La, giving them the name and emblem of Iceburg's company from the future.",
  },
  pluton_construction: {
    title: "Construction of Pluton",
    text: "Between -1000 and -800 years, using the blueprints brought back from the future, Loki and his crew of giant shipwrights build the battleship Pluton at Water 7 (turning the city into the shipwright capital and leaving behind the blueprints), before hiding the ship beneath the waters and borders of Wano Country for eight centuries.",
  },
  lili_ragnir: {
    title: "Arrival of Lili",
    text: "Accidentally hurled alone 800 years into the past, Lili lands completely isolated and amnesiac in her child's body frozen and weakened by Law's operation. All she retains of her origin are two blurred flashes: the shock of Conqueror's Haki from a figure in a straw hat, and a blue-haired woman screaming \"Lili!\"",
  },
  arche_noah: {
    title: "Ark Noah",
    text: "The colossal ship arrives at the bottom of the sea near Fish-Man Island, accompanied by Joy Boy's promise. The Fish-Men vow to protect the Ark for eight centuries until the promised day when Poseidon and the Sea Kings pull it to save Fish-Man Island.",
  },
  poneglyphes_lili: {
    title: "The Poneglyphs",
    text: "These indestructible stones from the future are scattered across the globe and entrusted to guardian peoples such as the Shandians, Minks, and Fish-Men. They hold the True History, the locations of the Ancient Weapons, and the route to Laugh Tale, but deciphering them is quickly outlawed by the World Government, giving birth to the mystery of the Void Century.",
  },
  symbole_d: {
    title: "The D.",
    text: "Inherited from messages sent from the future, the initial \"D.\" spreads among bloodlines opposed to the World Government. Relentlessly hunted by Imu for eight centuries, some clans end up hiding the initial within their names, like the Nefertari and Trafalgar families, until they forget its true origin.",
  },
  legendes: {
    title: "The Legends",
    text: "Peoples pass down the stories carved into the stones. The names of Davy Jones and Joy Boy reach Imu's ears. On Elbaph, the giants tell the legend of Dozan, the God of War, long before Loki is ever born.",
  },
  lettres_lili: {
    title: "Lili’s Letters",
    text: "Letters signed \"Lili\" appear in the past, notably in Alabasta and Elbaph, passing down the truth about the \"D.\" and warning future generations. Handed down in secret over the centuries, they forge the legend of Nefertari D. Lili.",
  },
  harley_usopp: {
    title: "The Harley",
    text: "This sacred text written by Usopp arrives in Elbaph, filled with poetic references to the Straw Hats' adventures (the gods of Skypiea, Dorry and Brogy's attack, the Three Worlds of Elbaph). It inspires the giant children to paint the great mural on Treasure Tree Adam.",
  },
  imu_nerona: {
    title: "Lili Becomes Imu Nerona",
    text: "Completely isolated, amnesiac, and weakened, Lili deciphers Poneglyph fragments speaking of Joy Boy destroying the world with his \"D.\" allies, of Davy Jones becoming King of the World, and of rising seas. Consumed by fear and paranoia, determined to save the world from Joy Boy and Davy Jones, she climbs atop the Red Line to escape the ocean, assumes the identity of Saint Imu of the House of Nerona, and receives Joy Boy's broadcast from the future, sealing her paranoia by confirming the threat is real.",
  },
  gouvernement_mondial: {
    title: "Birth of the World Government",
    text: "Under the identity of Saint Imu Nerona, she gathers the other 19 founding monarchs to create the World Government and secretly takes her seat upon the Empty Throne. She establishes her pacts, erases every trace of the \"Void Century\", and launches a global hunt against the D. Clan and anyone who tries to read the Poneglyphs, searching for Joy Boy, Davy Jones, Lili, and Dozan to prevent the prophecy foretold on the stones.",
  },
  creation_uranus: {
    title: "Creation of Uranus",
    text: "After the founding of the World Government, Imu's engineers assemble Uranus from advanced technologies found across the world. They discover that Lunarian fire can serve as an energy source to activate this weapon capable of wiping out an entire island. However, following the disappearance of their people, the few surviving Lunarians hunted by the World Government become nearly impossible to find, and the weapon can only be fired once before remaining dormant for centuries.",
  },
  ponts_wolf: {
    title: "The Four Wolf Bridges",
    text: "Convinced by her Poneglyph fragments that a 200-meter rise in sea level is inevitable, Imu orders the massive construction of the four Wolf Bridges (such as Tequila Wolf). In reality, she has been preparing her world for seven centuries for a flood that has not happened yet and will only occur during the Final War.",
  },
  congelation_galley_la: {
    title: "Freezing of Galley-La",
    text: "Seeing Uranus's blast descending from the sky, Loki freezes his companions (already in prisoner uniforms) in Ragnir's unbreakable ice to preserve them until the future, promising to return and thaw them. The ice blocks survive the impact, and unable to melt them, the World Government transfers them to the secret cold chamber of Punk Hazard.",
  },
  mort_loki: {
    title: "Destruction of Loki by Uranus",
    text: "Struck head-on in mid-air in his black dragon form by Uranus's blast powered by Lunarian fire, Loki is completely \"erased\" (the same Japanese verb kesu that Imu uses for Lulusia): this total disintegration annihilates the frequency of his old Nidhogg fruit along with him, no body falls back down, and Imu never sees his giant face.",
  },
  fruit_loki_ragnir: {
    title: "Loki’s Fruit & Ragnir",
    text: "With the old Nidhogg power annihilated alongside Dozan by Uranus's blast, what remains is the Nidhogg fruit created in the future that Loki had hidden on Elbaph upon his arrival. Surviving the impact, Ragnir returns straight to Aurust Castle to watch over this national treasure for over seven centuries, awaiting its new master.",
  },
  enies_lobby: {
    title: "Creation of Enies Lobby",
    text: "After the founding of the World Government, a fragile truce around Elbaph shatters following an incident that leads to the capture of Loki's crew (Galley-La) far away. Alerted by their letter sent to Elbaph, Dozan (Loki) rushes to rescue them as the black dragon Nidhogg near Impel Down. Viewing his intervention as betrayal, Imu unleashes Uranus powered by Lunarian fire: struck in mid-air in his dragon form, Loki is completely \"erased\" (the same Japanese verb kesu that Imu uses for Lulusia), his total disintegration annihilating the frequency of his old Nidhogg fruit along with him so no body falls back down and Imu never sees his giant face. The island is wiped off the map to leave the bottomless pit of Enies Lobby, and the weapon then remains dormant for centuries due to the lack of Lunarians, until Vegapunk creates the Mother Flame on Egghead.",
  },
  ryuma: {
    title: "Arrival of Zoro (Ryuma)",
    text: "Unlike Luffy or Sanji, whose legends travel only in writing, Zoro physically travels back in time to Wano Country. There he becomes the legendary God of the Blade, Shimotsuki Ryuma, drives back the forces of the World Government and its God's Knights, and permanently turns his sword Shusui into a black blade.",
  },
  wano_imprenable: {
    title: "Wano Becomes an Impregnable Fortress",
    text: "Thanks to Zoro's (Ryuma's) overwhelming might, every pirate and World Government force coveting the \"Country of Gold\" is repelled. Wano earns its reputation as an impregnable fortress for centuries to come, keeping its secrets safe until the right era.",
  },
  emeth: {
    title: "Emeth",
    text: "The Iron Giant, built in the future by Franky and bearing the Alabasta cross on his arm, lands 200 years before the present. He scales the Red Line to attack Mary Geoise before running out of energy and being sent to Egghead for study.",
  },
  chapeau_geant: {
    title: "The Giant Straw Hat",
    text: "Arriving in the past alongside Emeth because he was wearing it, this enormous straw hat is recovered by Imu after the assault on Mary Geoise and locked away inside a frozen chamber.",
  },
  haki_knot: {
    title: "The Haki Knot",
    text: "Hidden inside Emeth's body, Luffy's greatest Conqueror's Haki waits patiently for two centuries until the exact moment it must be untied to save the crew on Egghead.",
  },
  fruits_demon: {
    title: "Devil Fruits",
    text: "The great wave of Devil Fruits suddenly appears across the globe just one century before the present. This late arrival explains why the giants of Elbaph ruled the seas for 700 years.",
  },
  encyclopedie_fdd: {
    title: "Devil Fruit Encyclopedia",
    text: "Appearing alongside the great wave of Devil Fruits, the original Encyclopedia is quickly seized and censored by Imu. The World Government erases the true names of certain Mythical Zoans, renaming the Hito Hito no Mi, Model: Nika to the Gomu Gomu no Mi and Teach's Model: Davy Jones fruit to the Yami Yami no Mi.",
  },
  chapeau_paille: {
    title: "The Straw Hat",
    text: "A straw hat from the future arrives in this era and winds up in the hands of a young Gol D. Roger before he sets sail. Roger later passes it to Shanks, who entrusts it to its rightful owner, Monkey D. Luffy, without any of them realizing they are simply returning his own hat to him.",
  },
  brag_men: {
    title: "Brag Men",
    text: "A travel anthology written by Usopp under the pen name \"Louis Arnot\" (a pun on \"Liar Not\") begins circulating under the title Brag Men. Dismissed as a book of tall tales by the public, it actually preserves true accounts and warnings from the future, notably about Little Garden and Elbaph.",
  },
  sora_recit: {
    title: "The Legend of Sora",
    text: "An account from the future chronicling Sanji's feats against Germa 66 is picked up by the Navy. To turn it into propaganda, they scrub away his pirate origins, place a seagull on his head, and adapt it into the famous comic strip Sora, Warrior of the Sea.",
  },
  legende_ope_ope: {
    title: "The Legend of Law",
    text: "The tale of Law performing miracles and a secret surgery granting eternal youth at the cost of his own life spreads across the world. This story from the future births the legend of the Ope Ope no Mi (the \"Ultimate Devil Fruit\") and reaches figures like Doflamingo and Ivankov.",
  },
  livre_all_blue: {
    title: "The Book of All Blue",
    text: "A book illustrated by Sanji describing a legendary sea where all four oceans meet begins circulating across the world. Mistaken for an old sailors' fable, this book from the future nevertheless sparks Zeff's dream, and then young Sanji's.",
  },
  god_valley: {
    title: "Xebec Mistaken for Davy Jones",
    text: "Because Imu does not know the exact year the 800-year span ends, she strikes one generation (about 20 years) too early. At God Valley, she mistakes Rocks D. Xebec for Davy Jones and brings him down, while letting young Teach (the real Davy Jones) escape.",
  },
  one_piece_depot: {
    title: "The One Piece",
    text: "The Straw Hats' treasure lands on the final island right before Gol D. Roger's crew arrives. This late arrival prevents the crew's personal keepsakes from decaying over eight centuries.",
  },
  laugh_tale_roger: {
    title: "Roger at Laugh Tale",
    text: "Gol D. Roger finally reaches the last island and discovers the One Piece left behind by the future Straw Hats. Understanding the whole story, he bursts out laughing and names the island \"Laugh Tale\": he realizes he arrived too early for events that have not happened yet, especially since Poseidon has not even been born.",
  },
  execution_roger: {
    title: "Roger Mistaken for Joy Boy",
    text: "Still off by one generation, Imu mistakes Gol D. Roger for Joy Boy (Luffy) and believes she has eliminated the threat by executing him on the scaffold in Loguetown. Without realizing it, she instead lets Roger ignite the Great Age of Pirates that will lead the true Joy Boy to Laugh Tale.",
  },
  naissance_luffy: {
    title: "Birth of Luffy",
    text: "The true Joy Boy and Nika is finally born. He is neither an heir nor the reincarnation of an ancient hero: he is simply Monkey D. Luffy, who will live his adventure freely and create his own Void Century legend himself.",
  },
  titi_erreur: {
    title: "Titi Mistaken for Vivi",
    text: "Still haunted by her distorted memory of a blue-haired woman named \"Lili\", Imu misses by a generation once again and has Queen Nefertari Titi assassinated instead of Vivi. It is the most tragic irony of her reign: without knowing it, she has just killed her own grandmother.",
  },
  kuina: {
    title: "Kuina Mistaken for Ryuma",
    text: "Following the same premature hunt for legendary figures, Imu searches for the person who will become Ryuma in the future. Kuina is targeted instead of the true future Ryuma (Zoro) because she happens to be the strongest. Zoro inherits her promise along with her sword, the Wado Ichimonji, and goes on to become the world's greatest swordsman.",
  },
  galela_loki: {
    title: "Founding of Galley-La Company",
    text: "In Water 7, Iceburg founds the Galley-La Company. Without knowing it, he prepares the shipbuilding alliance with Loki's crew.",
  },
  thriller_bark_ryuma: {
    title: "Zoro Faces Himself",
    text: "On Thriller Bark, Zoro battles the zombie of Shimotsuki Ryuma and inherits his black blade, Shusui. Without having any way of knowing, Zoro is fighting his own future body (after his journey 400 years into the past) and claiming the very sword he will turn black himself in the past.",
  },
  egghead_emeth: {
    title: "Emeth Unleashes the Haki",
    text: "Awakened by the Drums of Liberation, Emeth unties on Egghead the knot of Conqueror's Haki sealed inside him 200 years earlier. The blast saves the Straw Hats, sends the Five Elders back, and triggers a traumatic shock in Imu at Mary Geoise, who instantly recognizes Luffy's Haki from right before she was cast into the past.",
  },
  elbaf_legende: {
    title: "Legend of Dozan and Nika",
    text: "Arriving on Elbaph, the crew discovers the Harley, the children's mural, and the myths of Sun God Nika and War God Dozan (wielding the hammer Ragnir and the Nidhogg fruit). Without yet grasping the full picture, Luffy and Loki come face to face with the very legends they themselves will create.",
  },
  guerre_finale: {
    title: "The Final War",
    text: "The ultimate clash of the Third World erupts between the grand coalition led by Luffy with the Ancient Weapons and the forces of the World Government.",
  },
  reveil_galley_la: {
    title: "Awakening of Galley-La",
    text: "During the Final War, Loki (armed with Ragnir) tracks down the cold chamber of Punk Hazard and finally thaws his Galley-La crew, fulfilling the promise made by his future self. The over 100 giants and Ancient Giants immediately join the battle alongside Luffy (Joy Boy) and Loki against Imu and her forces.",
  },
  destruction_ragnir: {
    title: "Destruction of Ragnir",
    text: "After eight centuries of waiting and one last great battle alongside Loki during the Final War, the old Ragnir hammer is destroyed.",
  },
  imu_liberee: {
    title: "Fall of Imu",
    text: "Luffy and his allies end Imu's 800-year reign and break her pacts. Facing Joy Boy, she realizes she has been fighting a phantom out of fear for eight centuries. Overwhelmed by shame, Lili keeps her true name silent and exiles herself alone upon the seas, preserving the secret of the time loop until the end.",
  },
  teach_roi: {
    title: "Blackbeard, King of the World",
    text: "Taking advantage of the chaos and power vacuum left after Imu's fall, Marshall D. Teach betrays the ideal of the \"D.\" and seizes the Empty Throne to become King of the World, forging the true legend of Davy Jones.",
  },
  chute_teach: {
    title: "Fall of Blackbeard",
    text: "Luffy faces and defeats Blackbeard, the real Davy Jones. His defeat brings the darkness of the Third World to a final close and ushers in the long-awaited Dawn of the One Piece world.",
  },
  all_blue: {
    title: "Creation of All Blue",
    text: "With the fall of the Red Line and Mary Geoise, the barriers dividing the planet crumble. The four oceans finally merge to create All Blue, fulfilling Sanji's dream.",
  },
  one_piece_decouverte: {
    title: "Discovery of the One Piece",
    text: "The Straw Hats finally reach Laugh Tale. Upon discovering the One Piece, they find their own keepsakes sent from the future and understand the whole truth: the Void Century is their own story. We realize at the same moment that the Straw Hats have been at the origin of all of One Piece from the start: the time loop is truly real!",
  },
  creation_poneglyphes: {
    title: "Creation of the Poneglyphs",
    text: "An era of peace begins as they prepare the dispatches to the past to create the conditions for their victory and close the loop. Nico Robin writes the True History, the locations of the Ancient Weapons, and Joy Boy's letter of apology, which the Kozuki Clan carves onto brand-new Poneglyphs.",
  },
  creation_noah: {
    title: "Creation of Ark Noah",
    text: "Since the old machines were destroyed during the Final War, the freed giants join Franky and Iceburg (Galley-La). Together, they build the new Ark Noah, while Franky and Iceburg draw the blueprints of Pluton. Once their mission is complete, the giants stay to live in this new world.",
  },
  creation_fruits: {
    title: "Creation of the Devil Fruits",
    text: "Freed from the World Government, Vegapunk, Chopper, and Franky engineer the Devil Fruits using the science of DNA and frequencies. By evolving Punk Records to translate human dreams and desires directly into DNA, Vegapunk brings his Egghead hypothesis to life before compiling the Encyclopedia and preparing the great dispatch into the past.",
  },
  creation_ragnir: {
    title: "Creation of Ragnir",
    text: "Following the destruction of the old hammer during the Final War, Franky and the giants forge a brand-new Ragnir hammer in the future, which Vegapunk feeds the Ratatoskr fruit before Loki carries it back to -1000 years.",
  },
  naissance_lili: {
    title: "Birth of Lili",
    text: "During these peaceful years, Nefertari D. Vivi and Trafalgar D. Water Law have a daughter whom they name Lili. She grows up happily alongside Luffy and the crew, and eats a Zoan as a child.",
  },
  law_sacrifice: {
    title: "Law’s Sacrifice",
    text: "Lili accidentally consumes a second Zoan. Her body immediately begins to implode from the clash of two fruits, fulfilling the rule foretold by CP9 (insane foreshadowing by Oda). To save her life, Law performs the Perennial Youth Operation of the Ope Ope no Mi: he sacrifices himself to make his daughter immortal, but trapped in a weakened, unstable child's body.",
  },
  depart_lili: {
    title: "Lili",
    text: "Just as they begin dispatching the Poneglyphs, the two Zoans frozen inside Lili's fragile body suddenly seize control and she attacks Vivi. Luffy immediately unleashes his Conqueror's Haki to stop her, but young Zunesha decides on its own to save Vivi: it pushes Lili, who falls alone into the rift toward -800 years while Vivi screams \"Lili!\" in despair. Realization hits immediately: Vivi and Luffy understand that Imu was Lili all along.",
  },
  crime_zunesha: {
    title: "Zunesha’s Crime",
    text: "When Lili's two Zoans suddenly seize control in front of the time portal, young Zunesha decides on its own to save Vivi by pushing Lili, who falls alone into the rift toward -800 years. This solitary choice that separates a child from her mother is its true crime.",
  },
  depart_lettres: {
    title: "Lili’s Letters",
    text: "Once she understands the loop, Vivi writes her letters and signs them \"Lili\" in tribute to her lost daughter. She sends them back 800 years to help and guide future generations.",
  },
  depart_emeth: {
    title: "Emeth",
    text: "Built in the future by Franky, the Iron Giant is sent 200 years into the past so he can reach Mary Geoise, and then Egghead, at the decisive moment to save Luffy.",
  },
  depart_chapeau: {
    title: "The Giant Straw Hat",
    text: "A giant straw hat gifted by Luffy travels with Emeth back 200 years, eventually ending up in Imu's hands.",
  },
  depart_haki: {
    title: "The Haki Knot",
    text: "Before the robot departs, Luffy seals his strongest Conqueror's Haki inside a knot hidden within Emeth, meant to be released two centuries later to save the Straw Hats on Egghead.",
  },
  depart_fdd: {
    title: "Devil Fruits",
    text: "The Devil Fruits engineered by Vegapunk, Chopper, and Franky are sent back between 100 and 60 years in the past to be scattered across the world by Vivi (using Kuma's power) at the right era.",
  },
  depart_encyclopedie: {
    title: "Devil Fruit Encyclopedia",
    text: "The complete catalog listing every Devil Fruit created is sent back in the same temporal wave, between 100 and 60 years in the past.",
  },
  depart_toki: {
    title: "Toki’s Devil Fruit",
    text: "Rather than being sent back alone at random, the Toki Toki no Mi is voluntarily carried to -1000 years by Loki so he can entrust it to the Amatsuki clan in Wano at the same time Loki and his crew hide Pluton there, keeping it out of the wrong hands and allowing Kozuki Toki to eat it around -830 years.",
  },
  depart_noah: {
    title: "Ark Noah",
    text: "Built anew in the future by Franky, Iceburg, and the Galley-La giants, the Ark is sent 800 years into the past near Fish-Man Island to await Shirahoshi and the day of the flood.",
  },
  depart_one_piece_depot: {
    title: "The One Piece",
    text: "The crew gathers personal mementos from each member (a painting by Luffy, treasures from Nami, Franky's technology, remedies from Chopper, a recording of Binks' Sake by Brook) to form the One Piece and send it to Laugh Tale 25 years in the past, just before Roger reaches the island: leaving themselves a gift across time for having lived this adventure.",
  },
  depart_poneglyphes: {
    title: "The Poneglyphs",
    text: "The stones carved by Nico Robin and the Kozuki Clan are sent 800 years into the past to preserve the True History and prepare the world for the coming of the new dawn.",
  },
  depart_symbole_d: {
    title: "The D.",
    text: "A symbol of the Dawn and the rising sun, the \"D.\" is sent back 800 years to become the rallying emblem of the clans standing against Imu.",
  },
  depart_legendes: {
    title: "The Legends",
    text: "Through the stories sent back into the past, the crew plants the myths of Joy Boy and Nika to keep the hope of liberation alive for eight centuries.",
  },
  depart_chapeau_paille: {
    title: "The Straw Hat",
    text: "Luffy makes his own straw hat before sending it back in time, between 100 and 60 years ago. All the beauty and poetry of the loop live in this gesture: passing from Roger to Shanks, it is actually Luffy giving himself his own straw hat across time.",
  },
  depart_brag_men: {
    title: "Brag Men",
    text: "Usopp sends back between 100 and 60 years ago his travel journals signed under the name Louis Arnot, which become the famous adventure book dismissed as unbelievable.",
  },
  depart_sora_recit: {
    title: "The Legend of Sora",
    text: "Usopp writes down Sanji's exploits against Germa 66 and sends them back between 100 and 60 years ago along with his other writings, laying the groundwork for the future legend of Sora.",
  },
  depart_legende_ope_ope: {
    title: "The Legend of Law",
    text: "To honor Trafalgar Law's memory, the crew includes the story of his sacrifice in the dispatch to 100 to 60 years ago (alongside Brag Men and the wave of Devil Fruits), giving birth to the myth of the Ope Ope no Mi and the Perennial Youth Operation.",
  },
  depart_livre_all_blue: {
    title: "The Book of All Blue",
    text: "Once All Blue becomes real after the fall of the Red Line, Sanji writes and illustrates this book about the sea where all four oceans meet and sends it back 100 to 60 years ago, sparking his own dream across time.",
  },
  depart_harley: {
    title: "The Harley",
    text: "Usopp sends 800 years into the past his mythological account of the Final Saga (Egghead, Elbaph, and the Final War), which inspires the Elbaph mural and carries the final promise of reunion.",
  },
  vivi_retrouvailles: {
    title: "Vivi Reunites with Lili",
    text: "Now knowing that Imu was her own daughter all along, Vivi sets out to find Lili, freed since the Final War. Their reunion fulfills the final promise of the Harley: \"And they will surely meet.\"",
  },
  grand_banquet: {
    title: "The Final Banquet",
    text: "The world is free, freed Lili has reunited with her mother, and every dream has come true. Luffy, his crew, and all their allies gather for the greatest banquet in history to celebrate the end of this epic journey and Luffy's dream, before the travelers' final departure to the past.",
  },
  depart_zunesha: {
    title: "Zunesha",
    text: "After seeing with its own eyes that Lili survived and reunited with Vivi at the banquet, Zunesha talks with Luffy about the choice it made alone regarding Lili. They agree on its mission to atone for its crime: stepping through the portal to -1000 years, carrying the Road Poneglyph, welcoming and protecting the tribe of Zou on its back, and walking for centuries without ever deciding alone again until Momonosuke's command.",
  },
  depart_loki: {
    title: "Loki",
    text: "Once the grand banquet ends, Loki (already bearing his own power) steps through the portal to -1000 years with Zunesha, his new Ragnir hammer, a new Nidhogg fruit created by Vegapunk, Toki's fruit, the blueprints of Pluton, and the name of Iceburg's Galley-La. His mission: hide this new Nidhogg fruit at Aurust Castle on Elbaph, found his giant crew in the past, build Pluton at Water 7 and hide it beneath Wano, while protecting Elbaph without ever revealing his identity or breaking the loop.",
  },
  depart_ragnir: {
    title: "Ragnir",
    text: "The new hammer reforged in the future and fused with the Ratatoskr fruit by Vegapunk accompanies Loki, the new Nidhogg fruit, and the blueprints of Pluton back to -1000 years. It allows Loki to freeze his captured crew against Uranus's strike, and after surviving the blast, it returns straight to Aurust Castle on Elbaph to watch over the new Nidhogg fruit that Loki had hidden there.",
  },
  depart_nidhogg: {
    title: "The Nidhogg Fruit",
    text: "Created in the future by Vegapunk like all the other Devil Fruits, this new Nidhogg fruit is carried by Loki to -1000 years (in addition to his own power already inside him) so it can be hidden upon arrival at Aurust Castle on Elbaph as the national treasure, without relying on any reincarnation.",
  },
  depart_plans_pluton: {
    title: "The Blueprints of Pluton",
    text: "Drawn in the future by Franky and Iceburg, the blueprints of Pluton travel back to -1000 years with Loki so he can build the battleship directly at Water 7 with his new crew and leave the blueprints behind for the island's shipwrights.",
  },
  depart_ryuma: {
    title: "Zoro’s Departure",
    text: "Once the celebration ends and his title as the world's greatest swordsman is won, Zoro also steps through the portal during the final dispatch to journey physically 400 years into the past to Wano (with Shusui still white). He accepts becoming the legendary Ryuma to protect the country and close his own loop.",
  },
  vie_de_pirate: {
    title: "And the Adventure Continues...",
    text: "The Void Century is now complete. Free from any destiny, Luffy and the Straw Hats set sail once again to enjoy their pirate lives and head toward brand-new adventures.",
  },
};
